"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type UpdateAppointmentAcceptanceResult = {
  success: boolean;
  message: string;
};

export async function updateHealthcareServiceAppointmentAcceptance(
  serviceId: string,
  acceptsAppointments: boolean,
): Promise<UpdateAppointmentAcceptanceResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();
  
  if (!session) {
    return {
      success: false,
      message: "You must be logged in to manage appointment acceptance.",
    };
  }
  
  // 2. Check appointment acceptance permission.
  const canManageAcceptance = await hasAdminPermission({
    services: ["manageAppointmentAcceptance"],
  });
  
  if (!canManageAcceptance) {
    return {
      success: false,
      message: "You are not authorised to manage appointment acceptance.",
    };
  }
  
  // 3. Validate the submitted information.
  const validServiceId = typeof serviceId === "string" ? serviceId.trim() : "";
  
  if (!validServiceId) {
    return {
      success: false,
      message: "Invalid healthcare service provided.",
    };
  }
  
  if (typeof acceptsAppointments !== "boolean") {
    return {
      success: false,
      message: "Invalid appointment acceptance status provided.",
    };
  }
  
  try {
    // 4. Update the service and record the action atomically.
    const result = await prisma.$transaction(async (tx) => {
      const service = await tx.healthcareService.findUnique({
        where: {
          id: validServiceId,
        },
        select: {
          id: true,
          name: true,
          isActive: true,
          acceptsAppointments: true,
          eligibilityStatus: true,
          category: {
            select: {
              isActive: true,
            },
          },
        },
      });
      
      if (!service) {
        return {
          success: false,
          message: "The selected healthcare service could not be found.",
        };
      }
      
      // 5. Prevent unnecessary updates and duplicate audit entries.
      if (service.acceptsAppointments === acceptsAppointments) {
        return {
          success: true,
          message: acceptsAppointments
            ? "This healthcare service is already accepting appointments."
            : "This healthcare service is already not accepting appointments.",
        };
      }
      
      // 6. Validate the requirements for enabling appointment acceptance.
      if (acceptsAppointments) {
        if (!service.isActive) {
          return {
            success: false,
            message:
              "Activate this healthcare service before enabling appointment acceptance.",
          };
        }

        if (service.eligibilityStatus !== "APPROVED") {
          return {
            success: false,
            message:
              "Only approved healthcare services can accept appointments.",
          };
        }

        if (!service.category.isActive) {
          return {
            success: false,
            message:
              "The service category is inactive. Activate its category before enabling appointment acceptance.",
          };
        }
      }

      // 7. Update only if the service still has its previous state.
      const updateResult = await tx.healthcareService.updateMany({
        where: {
          id: validServiceId,
          isActive: service.isActive,
          acceptsAppointments: service.acceptsAppointments,
          eligibilityStatus: service.eligibilityStatus,
          ...(acceptsAppointments
            ? {
                isActive: true,
                eligibilityStatus: "APPROVED",
                category: {
                  is: {
                    isActive: true,
                  },
                },
              }
            : {}),
        },
        data: {
          acceptsAppointments,
        },
      });

      if (updateResult.count === 0) {
        return {
          success: false,
          message:
            "This service's status or eligibility has changed. Please refresh and try again.",
        };
      }

      // 8. Record the action in the audit log.
      await tx.auditLog.create({
        data: {
          actorUser: {
            connect: {
              id: session.user.id,
            },
          },
          action: acceptsAppointments
            ? "HEALTHCARE_SERVICE_APPOINTMENT_ACCEPTANCE_ENABLED"
            : "HEALTHCARE_SERVICE_APPOINTMENT_ACCEPTANCE_DISABLED",
          entityType: "HealthcareService",
          entityId: service.id,

          previousValues: {
            isActive: service.isActive,
            acceptsAppointments: service.acceptsAppointments,
          },

          newValues: {
            isActive: service.isActive,
            acceptsAppointments,
          },
        },
      });

      return {
        success: true,
        message: acceptsAppointments
          ? "Appointment acceptance enabled successfully."
          : "Appointment acceptance disabled successfully.",
      };
    });

    // 9. Refresh the Healthcare Services page.
    if (result.success) {
      revalidatePath("/admin/services");
    }

    return result;
  } catch (error) {
    console.error(
      "Failed to update healthcare service appointment acceptance:",
      error,
    );

    return {
      success: false,
      message: "Unable to update appointment acceptance. Please try again.",
    };
  }
}
