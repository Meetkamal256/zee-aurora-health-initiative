"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type UpdateServiceCategoryInput = {
  categoryId: string;
  name: string;
  description: string;
  sortOrder: number;
};

type UpdateServiceCategoryResult = {
  success: boolean;
  message: string;
};

export async function updateServiceCategory(
  input: UpdateServiceCategoryInput,
): Promise<UpdateServiceCategoryResult> {
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to update a service category.",
    };
  }

  const canUpdate = await hasAdminPermission({
    services: ["update"],
  });

  if (!canUpdate) {
    return {
      success: false,
      message: "You are not authorised to update service categories.",
    };
  }

  const categoryId =
    typeof input.categoryId === "string" ? input.categoryId.trim() : "";
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const description =
    typeof input.description === "string" ? input.description.trim() : "";

  if (!categoryId || !name || name.length > 100) {
    return {
      success: false,
      message: "Please provide a valid category name.",
    };
  }

  if (description.length > 2000) {
    return {
      success: false,
      message: "The description cannot exceed 2,000 characters.",
    };
  }

  if (!Number.isInteger(input.sortOrder) || input.sortOrder < 0) {
    return {
      success: false,
      message: "Display order must be a non-negative whole number.",
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const category = await tx.healthcareServiceCategory.findUnique({
        where: { id: categoryId },
        select: {
          id: true,
          name: true,
          description: true,
          sortOrder: true,
        },
      });

      if (!category) {
        return {
          success: false,
          message: "The selected category could not be found.",
        };
      }

      const duplicateName = await tx.healthcareServiceCategory.findFirst({
        where: {
          id: { not: categoryId },
          name: {
            equals: name,
            mode: "insensitive",
          },
        },
        select: { id: true },
      });

      if (duplicateName) {
        return {
          success: false,
          message: "A category with this name already exists.",
        };
      }

      await tx.healthcareServiceCategory.update({
        where: { id: categoryId },
        data: {
          name,
          description: description || null,
          sortOrder: input.sortOrder,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUser: {
            connect: {
              id: session.user.id,
            },
          },
          action: "SERVICE_CATEGORY_UPDATED",
          entityType: "HealthcareServiceCategory",
          entityId: category.id,
          previousValues: {
            name: category.name,
            description: category.description,
            sortOrder: category.sortOrder,
          },
          newValues: {
            name,
            description: description || null,
            sortOrder: input.sortOrder,
          },
        },
      });

      return {
        success: true,
        message: "Service category updated successfully.",
      };
    });

    if (result.success) {
      revalidatePath("/admin/services");
    }

    return result;
  } catch (error) {
    console.error("Failed to update service category:", error);

    return {
      success: false,
      message: "Unable to update the category. Please try again.",
    };
  }
}
