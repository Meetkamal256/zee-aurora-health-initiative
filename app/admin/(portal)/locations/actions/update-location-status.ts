"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type LocationStatusAction = "ACTIVATE" | "DEACTIVATE";

type UpdateLocationStatusResult = {
  success: boolean;
  message: string;
};

export async function updateLocationStatus(
  locationId: string,
  action: LocationStatusAction,
  reason?: string,
): Promise<UpdateLocationStatusResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to manage healthcare location status.",
    };
  }

  // 2. Check status-management permission.
  const canManageStatus = await hasAdminPermission({
    locations: ["deactivate"],
  });

  if (!canManageStatus) {
    return {
      success: false,
      message: "You are not authorised to manage healthcare location status.",
    };
  }

  // 3. Validate the submitted information.
  const validLocationId =
    typeof locationId === "string" ? locationId.trim() : "";

  if (!validLocationId) {
    return {
      success: false,
      message: "Invalid healthcare location provided.",
    };
  }

  if (action !== "ACTIVATE" && action !== "DEACTIVATE") {
    return {
      success: false,
      message: "Invalid location status action provided.",
    };
  }

  const statusReason = typeof reason === "string" ? reason.trim() : "";

  if (action === "DEACTIVATE" && !statusReason) {
    return {
      success: false,
      message: "Please provide a reason for deactivating this location.",
    };
  }

  if (statusReason.length > 2000) {
    return {
      success: false,
      message: "The reason must not exceed 2,000 characters.",
    };
  }

  try {
    // 4. Update the location and record the action atomically.
    const result = await prisma.$transaction(async (tx) => {
      const location = await tx.healthcareLocation.findUnique({
        where: {
          id: validLocationId,
        },
        select: {
          id: true,
          name: true,
          isActive: true,
        },
      });

      if (!location) {
        return {
          success: false,
          message: "The selected healthcare location could not be found.",
        };
      }

      const activating = action === "ACTIVATE";

      // 5. Prevent unnecessary updates and duplicate audit entries.
      if (location.isActive === activating) {
        return {
          success: true,
          message: activating
            ? "This healthcare location is already active."
            : "This healthcare location is already inactive.",
        };
      }

      // 6. Update only if the location still has its previous state.
      const updateResult = await tx.healthcareLocation.updateMany({
        where: {
          id: validLocationId,
          isActive: location.isActive,
        },
        data: {
          isActive: activating,
        },
      });

      if (updateResult.count === 0) {
        return {
          success: false,
          message:
            "This location's status has changed. Please refresh and try again.",
        };
      }

      // 7. Record the action in the audit log.
      await tx.auditLog.create({
        data: {
          actorUser: {
            connect: {
              id: session.user.id,
            },
          },
          action: activating
            ? "HEALTHCARE_LOCATION_ACTIVATED"
            : "HEALTHCARE_LOCATION_DEACTIVATED",
          entityType: "HealthcareLocation",
          entityId: location.id,
          reason: statusReason || null,

          previousValues: {
            isActive: location.isActive,
          },

          newValues: {
            isActive: activating,
          },
        },
      });

      return {
        success: true,
        message: activating
          ? "Healthcare location activated successfully."
          : "Healthcare location deactivated successfully. Existing records and assignments have been preserved.",
      };
    });

    // 8. Refresh the Healthcare Locations page.
    if (result.success) {
      revalidatePath("/admin/locations");
    }

    return result;
  } catch (error) {
    console.error("Failed to update healthcare location status:", error);

    return {
      success: false,
      message:
        "Unable to update the healthcare location status. Please try again.",
    };
  }
}
