"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type ServiceStatusAction = "ACTIVATE" | "DEACTIVATE";

type UpdateHealthcareServiceStatusResult = {
  success: boolean;
  message: string;
};

export async function updateHealthcareServiceStatus(
  serviceId: string,
  action: ServiceStatusAction,
  reason?: string,
): Promise<UpdateHealthcareServiceStatusResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to manage healthcare service status.",
    };
  }

  // 2. Check status-management permission.
  const canManageStatus = await hasAdminPermission({
    services: ["deactivate"],
  });

  if (!canManageStatus) {
    return {
      success: false,
      message: "You are not authorised to manage healthcare service status.",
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

  if (action !== "ACTIVATE" && action !== "DEACTIVATE") {
    return {
      success: false,
      message: "Invalid service status action provided.",
    };
  }

  const statusReason = typeof reason === "string" ? reason.trim() : "";

  if (action === "DEACTIVATE" && !statusReason) {
    return {
      success: false,
      message: "Please provide a reason for deactivating this service.",
    };
  }

  if (statusReason.length > 2000) {
    return {
      success: false,
      message: "The reason must not exceed 2,000 characters.",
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

      const activating = action === "ACTIVATE";

      // 5. Prevent unnecessary updates and duplicate audit entries.
      if (service.isActive === activating) {
        return {
          success: true,
          message: activating
            ? "This healthcare service is already active."
            : "This healthcare service is already inactive.",
        };
      }

      // 6. Validate activation requirements.
      if (activating) {
        if (service.eligibilityStatus !== "APPROVED") {
          return {
            success: false,
            message: "Only approved healthcare services can be activated.",
          };
        }

        if (!service.category.isActive) {
          return {
            success: false,
            message:
              "The service category is inactive. Activate its category before activating this service.",
          };
        }
      }

      // 7. Update only if the service still has its previous state.
      const updateResult = await tx.healthcareService.updateMany({
        where: {
          id: validServiceId,
          isActive: service.isActive,
          ...(activating
            ? {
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
          isActive: activating,
          acceptsAppointments: false,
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
          action: activating
            ? "HEALTHCARE_SERVICE_ACTIVATED"
            : "HEALTHCARE_SERVICE_DEACTIVATED",
          entityType: "HealthcareService",
          entityId: service.id,
          reason: statusReason || null,

          previousValues: {
            isActive: service.isActive,
            acceptsAppointments: service.acceptsAppointments,
          },

          newValues: {
            isActive: activating,
            acceptsAppointments: false,
          },
        },
      });

      return {
        success: true,
        message: activating
          ? "Healthcare service activated successfully. Appointment acceptance remains disabled."
          : "Healthcare service deactivated successfully.",
      };
    });

    // 9. Refresh the Healthcare Services page.
    if (result.success) {
      revalidatePath("/admin/services");
    }

    return result;
  } catch (error) {
    console.error("Failed to update healthcare service status:", error);

    return {
      success: false,
      message:
        "Unable to update the healthcare service status. Please try again.",
    };
  }
}
