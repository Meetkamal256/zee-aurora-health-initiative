"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type UpdateServiceCategoryStatusResult = {
  success: boolean;
  message: string;
};

export async function updateServiceCategoryStatus(
  categoryId: string,
  isActive: boolean,
): Promise<UpdateServiceCategoryStatusResult> {
  // 1. Check authentication
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to update a service category.",
    };
  }

  // 2. Check authorization
  const canUpdate = await hasAdminPermission({
    services: ["update"],
  });

  if (!canUpdate) {
    return {
      success: false,
      message: "You are not authorised to update service categories.",
    };
  }

  // 3. Validate input
  const validCategoryId =
    typeof categoryId === "string" ? categoryId.trim() : "";

  if (!validCategoryId || typeof isActive !== "boolean") {
    return {
      success: false,
      message: "Invalid category information provided.",
    };
  }

  try {
    // 4. Update category and record audit log in one transaction
    const result = await prisma.$transaction(async (tx) => {
      const category = await tx.healthcareServiceCategory.findUnique({
        where: { id: validCategoryId },
        select: {
          id: true,
          name: true,
          isActive: true,
        },
      });

      if (!category) {
        return {
          success: false,
          message: "The selected service category could not be found.",
        };
      }

      // Avoid unnecessary updates and duplicate audit entries
      if (category.isActive === isActive) {
        return {
          success: true,
          message: `This category is already ${isActive ? "active" : "inactive"}.`,
        };
      }

      // Prevent deactivation while active services exist
      if (!isActive) {
        const activeServices = await tx.healthcareService.count({
          where: {
            categoryId: validCategoryId,
            isActive: true,
          },
        });

        if (activeServices > 0) {
          return {
            success: false,
            message: `This category cannot be deactivated because it has ${activeServices} active healthcare service(s). Deactivate those services first.`,
          };
        }
      }

      // Update category status
      await tx.healthcareServiceCategory.update({
        where: { id: validCategoryId },
        data: { isActive },
      });

      // Record the status change
      await tx.auditLog.create({
        data: {
          actorUser: {
            connect: {
              id: session.user.id,
            },
          },
          action: isActive
            ? "SERVICE_CATEGORY_ACTIVATED"
            : "SERVICE_CATEGORY_DEACTIVATED",
          entityType: "HealthcareServiceCategory",
          entityId: category.id,
          previousValues: {
            name: category.name,
            isActive: category.isActive,
          },
          newValues: {
            name: category.name,
            isActive,
          },
        },
      });

      return {
        success: true,
        message: `Service category ${isActive ? "activated" : "deactivated"} successfully.`,
      };
    });

    // 5. Refresh the Healthcare Services page after a successful change
    if (result.success) {
      revalidatePath("/admin/services");
    }

    return result;
  } catch (error) {
    console.error("Failed to update service category status:", error);

    return {
      success: false,
      message: "Unable to update the category status. Please try again.",
    };
  }
}
