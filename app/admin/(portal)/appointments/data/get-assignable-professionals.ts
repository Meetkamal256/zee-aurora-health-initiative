import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

import { evaluateProfessionalEligibility } from "../../healthcare-professionals/lib/evaluate-professional-eligibility";

type AppointmentMode = "IN_PERSON" | "HOME_VISIT" | "VIRTUAL";

type AssignableProfessional = {
  id: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  specialty: string | null;
};

type GetAssignableProfessionalsResult = {
  appointmentId: string;
  serviceName: string;
  mode: AppointmentMode | null;
  location: {
    id: string;
    name: string;
  } | null;
  currentProfessionalId: string | null;
  professionals: AssignableProfessional[];
  message: string | null;
};

export async function getAssignableProfessionals(
  appointmentIdInput: string,
): Promise<GetAssignableProfessionalsResult | null> {
  const canAssignAppointments = await hasAdminPermission({
    appointments: ["assign"],
  });
  
  if (!canAssignAppointments) {
    return null;
  }
  
  const appointmentId =
    typeof appointmentIdInput === "string" ? appointmentIdInput.trim() : "";
  
  if (!appointmentId) {
    return null;
  }
  
  const appointment = await prisma.appointment.findUnique({
    where: {
      id: appointmentId,
    },
    select: {
      id: true,
      status: true,
      professionalId: true,
      mode: true,
      locationId: true,
      
      service: {
        select: {
          id: true,
          name: true,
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
      
      location: {
        select: {
          id: true,
          name: true,
          isActive: true,
        },
      },
    },
  });
  
  if (!appointment || appointment.status !== "UNDER_REVIEW") {
    return null;
  }
  
  const baseResult = {
    appointmentId: appointment.id,
    serviceName: appointment.service.name,
    mode: appointment.mode,
    location: appointment.location
      ? {
          id: appointment.location.id,
          name: appointment.location.name,
        }
      : null,
    currentProfessionalId: appointment.professionalId,
  };
  
  if (!appointment.mode) {
    return {
      ...baseResult,
      professionals: [],
      message:
        "An appointment mode must be selected before assigning a professional.",
    };
  }
  
  if (
    appointment.service.eligibilityStatus !== "APPROVED" ||
    !appointment.service.isActive ||
    !appointment.service.acceptsAppointments ||
    !appointment.service.category.isActive
  ) {
    return {
      ...baseResult,
      professionals: [],
      message:
        "This healthcare service is not currently available for appointments.",
    };
  }
  
  const serviceSupportsMode = appointment.service.appointmentModes.some(
    (item) => item.mode === appointment.mode,
  );
  
  if (!serviceSupportsMode) {
    return {
      ...baseResult,
      professionals: [],
      message: "The selected service does not support this appointment mode.",
    };
  }
  
  if (appointment.mode === "IN_PERSON") {
    if (!appointment.locationId || !appointment.location) {
      return {
        ...baseResult,
        professionals: [],
        message:
          "Select an active healthcare location before assigning an in-person professional.",
      };
    }
    
    if (!appointment.location.isActive) {
      return {
        ...baseResult,
        professionals: [],
        message:
          "The selected healthcare location is inactive. Update the appointment location before assigning a professional.",
      };
    }
  }
  
  const assignments = await prisma.professionalService.findMany({
    where: {
      serviceId: appointment.service.id,
      isActive: true,
      
      modes: {
        some: {
          mode: appointment.mode,
        },
      },
      
      professional: {
        profileStatus: "APPROVED",
        operationalStatus: "ACTIVE",
        
        ...(appointment.mode === "IN_PERSON"
          ? {
              locations: {
                some: {
                  locationId: appointment.locationId!,
                  isActive: true,
                  location: {
                    isActive: true,
                  },
                },
              },
            }
          : {}),
      },
    },
    
    select: {
      isActive: true,
      
      modes: {
        select: {
          mode: true,
        },
      },
      
      professional: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
          specialty: true,
          profileStatus: true,
          operationalStatus: true,

          credentials: {
            select: {
              credentialName: true,
              credentialType: true,
              issuingBody: true,
              issueDate: true,
              expiryDate: true,
              verificationStatus: true,
            },
          },
        },
      },
    },

    orderBy: [
      {
        professional: {
          firstName: "asc",
        },
      },
      {
        professional: {
          lastName: "asc",
        },
      },
    ],
  });

  const professionals: AssignableProfessional[] = [];

  for (const assignment of assignments) {
    const eligibility = evaluateProfessionalEligibility({
      professional: {
        profileStatus: assignment.professional.profileStatus,
        operationalStatus: assignment.professional.operationalStatus,
        credentials: assignment.professional.credentials,
      },

      service: {
        eligibilityStatus: appointment.service.eligibilityStatus,
        isActive: appointment.service.isActive,
        acceptsAppointments: appointment.service.acceptsAppointments,
        category: appointment.service.category,
        appointmentModes: appointment.service.appointmentModes,
        credentialRequirementGroups:
          appointment.service.credentialRequirementGroups,
      },

      assignment: {
        isActive: assignment.isActive,
        modes: assignment.modes,
      },
    });

    if (!eligibility.isEligible) {
      continue;
    }

    professionals.push({
      id: assignment.professional.id,
      firstName: assignment.professional.firstName,
      lastName: assignment.professional.lastName,
      jobTitle: assignment.professional.jobTitle,
      specialty: assignment.professional.specialty,
    });
  }

  return {
    ...baseResult,
    professionals,
    message:
      professionals.length === 0
        ? "No eligible healthcare professionals are currently available for this service, mode and location."
        : null,
  };
}
