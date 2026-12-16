import "server-only";

import { prisma } from "@/lib/db/prisma";
import { getAdminSession, hasAdminPermissionForRole } from "@/lib/auth/session";

import { evaluateProfessionalEligibility } from "../lib/evaluate-professional-eligibility";

export async function getProfessionalById(id: string) {
  // Authenticate the administrator once.
  const session = await getAdminSession();

  if (!session) {
    return null;
  }
  
  const role = session.user.role as
    | "superadmin"
    | "admin"
    | "appointmentManager"
    | "contentManager";

  // Check whether the administrator can read professional information.
  const canReadProfessionals = await hasAdminPermissionForRole(role, {
    professionals: ["read"],
  });

  if (!canReadProfessionals) {
    return null;
  }

  // Check credential permissions separately.
  const canReadCredentials = await hasAdminPermissionForRole(role, {
    credentials: ["read"],
  });

  // Check whether the administrator can manage service assignments.
  const canManageServices = await hasAdminPermissionForRole(role, {
    professionals: ["manageServices"],
  });

  const professional = await prisma.healthcareProfessional.findUnique({
    where: { id },
    include: {
      services: {
        include: {
          service: {
            select: {
              id: true,
              name: true,
              slug: true,
              eligibilityStatus: true,
              isActive: true,
              acceptsAppointments: true,
              category: {
                select: {
                  isActive: true,
                },
              },
              appointmentModes: {
                select: {
                  mode: true,
                },
              },
              credentialRequirementGroups: {
                select: {
                  name: true,
                  matchMode: true,
                  requirements: {
                    select: {
                      credentialType: true,
                      credentialName: true,
                      issuingBody: true,
                    },
                  },
                },
              },
            },
          },
          modes: true,
        },
        orderBy: { createdAt: "desc" },
      },
      locations: {
        include: {
          location: true,
        },
        orderBy: { createdAt: "desc" },
      },
      availability: {
        include: {
          professionalLocation: {
            include: {
              location: true,
            },
          },
        },
        orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      },
      availabilityExceptions: {
        orderBy: { startAt: "desc" },
      },
    },
  });

  if (!professional) {
    return null;
  }

  // Retrieve services that are eligible for a new assignment.
  // Only administrators with the appropriate permission need this data.
  const assignableServices = canManageServices
    ? await prisma.healthcareService.findMany({
        where: {
          eligibilityStatus: "APPROVED",
          isActive: true,
          acceptsAppointments: true,
          category: {
            isActive: true,
          },
          id: {
            notIn: professional.services.map(
              (assignment) => assignment.serviceId,
            ),
          },
        },
        select: {
          id: true,
          name: true,
          slug: true,
          appointmentModes: {
            select: {
              mode: true,
            },
          },
        },
        orderBy: {
          name: "asc",
        },
      })
    : [];

  // Retrieve credentials needed for eligibility evaluation.
  // Only the fields required by the evaluator are selected.
  const eligibilityCredentials = await prisma.professionalCredential.findMany({
    where: { professionalId: id },
    select: {
      credentialName: true,
      credentialType: true,
      issuingBody: true,
      issueDate: true,
      expiryDate: true,
      verificationStatus: true,
    },
  });

  // Calculate eligibility independently for every service assignment.
  const servicesWithEligibility = professional.services.map((assignment) => {
    const eligibility = evaluateProfessionalEligibility({
      professional: {
        profileStatus: professional.profileStatus,
        operationalStatus: professional.operationalStatus,
        credentials: eligibilityCredentials,
      },
      service: {
        eligibilityStatus: assignment.service.eligibilityStatus,
        isActive: assignment.service.isActive,
        acceptsAppointments: assignment.service.acceptsAppointments,
        category: assignment.service.category,
        appointmentModes: assignment.service.appointmentModes,
        credentialRequirementGroups:
          assignment.service.credentialRequirementGroups,
      },
      assignment: {
        isActive: assignment.isActive,
        modes: assignment.modes,
      },
    });

    return {
      ...assignment,
      eligibility: canReadCredentials
        ? eligibility
        : {
            isEligible: eligibility.isEligible,
            reasons: [],
          },
    };
  });

  // Only retrieve detailed credential records when the user
  // has explicit permission to read credential information.
  const credentials = canReadCredentials
    ? await prisma.professionalCredential.findMany({
        where: { professionalId: id },
        orderBy: { createdAt: "desc" },
        include: {
          documents: {
            orderBy: { createdAt: "desc" },
            include: {
              uploadedBy: {
                select: {
                  id: true,
                  name: true,
                },
              },
              reviewedBy: {
                select: {
                  id: true,
                  name: true,
                },
              },
              reviews: {
                orderBy: { createdAt: "desc" },
                include: {
                  reviewer: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                },
              },
            },
          },
          verifications: {
            orderBy: { createdAt: "desc" },
            include: {
              reviewedBy: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      })
    : [];

  const publicUrl = process.env.R2_PUBLIC_URL?.replace(/\/$/, "");

  return {
    ...professional,
    services: servicesWithEligibility,
    credentials,
    canReadCredentials,
    canManageServices,
    assignableServices,
    image:
      professional.image && !professional.image.startsWith("http")
        ? publicUrl
          ? `${publicUrl}/${professional.image.replace(/^\/+/, "")}`
          : null
        : professional.image,
  };
}
