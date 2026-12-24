"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

import { evaluateProfessionalEligibility } from "../../healthcare-professionals/lib/evaluate-professional-eligibility";

type AssignAppointmentProfessionalResult = {
  success: boolean;
  message: string;
  appointmentId?: string;
};

type AssignmentResult =
  | { kind: "not-found" }
  | { kind: "not-under-review" }
  | { kind: "invalid-professional" }
  | { kind: "ineligible"; reasons: string[] }
  | { kind: "already-assigned" }
  | { kind: "success"; appointmentId: string };

function cleanString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function assignAppointmentProfessional(
  appointmentIdInput: string,
  professionalIdInput: string,
  reasonInput?: string,
): Promise<AssignAppointmentProfessionalResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to assign a professional.",
    };
  }

  // 2. Check the dedicated assignment permission.
  const canAssign = await hasAdminPermission({
    appointments: ["assign"],
  });

  if (!canAssign) {
    return {
      success: false,
      message: "You are not authorised to assign professionals.",
    };
  }

  // 3. Validate the supplied values.
  const appointmentId = cleanString(appointmentIdInput);
  const professionalId = cleanString(professionalIdInput);
  const reason = cleanString(reasonInput);

  if (!appointmentId || !professionalId) {
    return {
      success: false,
      message: "Select a valid appointment and healthcare professional.",
    };
  }

  try {
    const result = await prisma.$transaction(
      async (tx): Promise<AssignmentResult> => {
        const appointment = await tx.appointment.findUnique({
          where: { id: appointmentId },
          select: {
            id: true,
            reference: true,
            status: true,
            professionalId: true,
            serviceId: true,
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
                  select: { isActive: true },
                },
                appointmentModes: {
                  select: { mode: true },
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
                isActive: true,
              },
            },
          },
        });

        if (!appointment) {
          return { kind: "not-found" };
        }

        if (appointment.status !== "UNDER_REVIEW") {
          return { kind: "not-under-review" };
        }

        if (appointment.professionalId === professionalId) {
          return { kind: "already-assigned" };
        }

        if (
          !appointment.mode ||
          appointment.service.eligibilityStatus !== "APPROVED" ||
          !appointment.service.isActive ||
          !appointment.service.acceptsAppointments ||
          !appointment.service.category.isActive ||
          !appointment.service.appointmentModes.some(
            (item) => item.mode === appointment.mode,
          )
        ) {
          return {
            kind: "ineligible",
            reasons: [
              "The appointment service or mode is no longer available for assignment.",
            ],
          };
        }

        // In-person appointments must have an active location.
        if (
          appointment.mode === "IN_PERSON" &&
          (!appointment.locationId ||
            !appointment.location ||
            !appointment.location.isActive)
        ) {
          return {
            kind: "ineligible",
            reasons: [
              "The appointment must have an active location before assigning a professional.",
            ],
          };
        }

        // Fetch the professional and their existing service assignment.
        const professional = await tx.healthcareProfessional.findUnique({
          where: { id: professionalId },
          select: {
            id: true,
            firstName: true,
            lastName: true,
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
            services: {
              where: {
                serviceId: appointment.serviceId,
                isActive: true,
              },
              select: {
                isActive: true,
                modes: {
                  select: { mode: true },
                },
              },
            },
            ...(appointment.mode === "IN_PERSON"
              ? {
                  locations: {
                    where: {
                      locationId: appointment.locationId!,
                      isActive: true,
                      location: { isActive: true },
                    },
                    select: { id: true },
                  },
                }
              : {}),
          },
        });
        
        if (!professional) {
          return { kind: "invalid-professional" };
        }
        
        const serviceAssignment = professional.services[0];
        
        if (!serviceAssignment) {
          return {
            kind: "ineligible",
            reasons: [
              "The professional does not have an active assignment to this service.",
            ],
          };
        }
        
        // Reuse the existing eligibility rules instead of duplicating them.
        const eligibility = evaluateProfessionalEligibility({
          professional: {
            profileStatus: professional.profileStatus,
            operationalStatus: professional.operationalStatus,
            credentials: professional.credentials,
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
            isActive: serviceAssignment.isActive,
            modes: serviceAssignment.modes,
          },
        });
        
        if (!eligibility.isEligible) {
          // Do not expose credential-related eligibility details without credential access.
          return {
            kind: "ineligible",
            reasons: [
              "The selected professional is no longer eligible for this service. Please review their eligibility or select another professional.",
            ],
          };
        }
        
        // Check the requested appointment mode explicitly.
        const supportsAppointmentMode = serviceAssignment.modes.some(
          (item) => item.mode === appointment.mode,
        );
        
        if (!supportsAppointmentMode) {
          return {
            kind: "ineligible",
            reasons: [
              "The professional is not assigned to this appointment mode.",
            ],
          };
        }
        
        // In-person assignments must match the appointment's location.
        if (
          appointment.mode === "IN_PERSON" &&
          (!("locations" in professional) ||
            professional.locations.length === 0)
        ) {
          return {
            kind: "ineligible",
            reasons: [
              "The professional is not actively assigned to this healthcare location.",
            ],
          };
        }
        
        // Require a reason when replacing an existing professional.
        if (appointment.professionalId && !reason) {
          return {
            kind: "ineligible",
            reasons: [
              "A reason is required when changing the assigned professional.",
            ],
          };
        }
        
        // Conditional update prevents simultaneous assignments from overwriting each other.
        const updated = await tx.appointment.updateMany({
          where: {
            id: appointmentId,
            status: "UNDER_REVIEW",
            professionalId: appointment.professionalId,
          },
          data: {
            professionalId,
            professionalNameSnapshot: `${professional.firstName} ${professional.lastName}`,
          },
        });
        
        if (updated.count !== 1) {
          return { kind: "not-under-review" };
        }
        
        // Preserve the previous and new professional for the assignment history.
        await tx.appointmentAssignmentHistory.create({
          data: {
            appointmentId,
            assignmentType: "PROFESSIONAL",
            previousProfessionalId: appointment.professionalId,
            newProfessionalId: professionalId,
            changedById: session.user.id,
            actorType: "USER",
            reason:
              reason ||
              "Professional assigned to appointment by an administrator.",
          },
        });
        
        // Keep the audit record in the same transaction as the assignment.
        await tx.auditLog.create({
          data: {
            actorUserId: session.user.id,
            action: appointment.professionalId
              ? "APPOINTMENT_PROFESSIONAL_REASSIGNED"
              : "APPOINTMENT_PROFESSIONAL_ASSIGNED",
            entityType: "Appointment",
            entityId: appointmentId,
            previousValues: {
              reference: appointment.reference,
              professionalId: appointment.professionalId,
            },
            newValues: {
              reference: appointment.reference,
              professionalId,
              professionalName: `${professional.firstName} ${professional.lastName}`,
              assignedById: session.user.id,
              reason: reason || null,
            },
          },
        });

        return {
          kind: "success",
          appointmentId: appointment.id,
        };
      },
      {
        isolationLevel: "Serializable",
      },
    );

    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The appointment could not be found.",
      };
    }

    if (result.kind === "not-under-review") {
      return {
        success: false,
        message:
          "This appointment is no longer available for assignment. Please refresh and try again.",
      };
    }

    if (result.kind === "invalid-professional") {
      return {
        success: false,
        message: "The selected healthcare professional could not be found.",
      };
    }

    if (result.kind === "already-assigned") {
      return {
        success: false,
        message: "This professional is already assigned to the appointment.",
      };
    }

    if (result.kind === "ineligible") {
      return {
        success: false,
        message: result.reasons.join(" "),
      };
    }

    // Refresh the appointments, details and dashboard pages.
    revalidatePath("/admin/appointments");
    revalidatePath(`/admin/appointments/${result.appointmentId}`);
    revalidatePath("/admin/dashboard");

    return {
      success: true,
      message: "Healthcare professional assigned successfully.",
      appointmentId: result.appointmentId,
    };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2034"
    ) {
      return {
        success: false,
        message:
          "Another appointment change occurred at the same time. Please refresh and try again.",
      };
    }

    console.error("Failed to assign appointment professional:", error);

    return {
      success: false,
      message:
        "Unable to assign the healthcare professional. Please try again.",
    };
  }
}
