"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type CreateServiceCategoryInput = {
  name: string;
  description?: string;
  sortOrder?: number;
};

type CreateServiceCategoryResult = {
  success: boolean;
  message: string;
  categoryId?: string;
};

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function createServiceCategory(
  input: CreateServiceCategoryInput,
): Promise<CreateServiceCategoryResult> {
  // 1. Check authentication
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to create a service category.",
    };
  }

  // 2. Check authorization
  const canCreate = await hasAdminPermission({
    services: ["create"],
  });

  if (!canCreate) {
    return {
      success: false,
      message: "You are not authorised to create service categories.",
    };
  }

  // 3. Extract and validate input
  const name = typeof input?.name === "string" ? input.name.trim() : "";

  const description =
    typeof input?.description === "string" ? input.description.trim() : "";

  const sortOrder = input?.sortOrder ?? 0;

  if (!name) {
    return {
      success: false,
      message: "Please provide a category name.",
    };
  }

  if (name.length > 100) {
    return {
      success: false,
      message: "The category name must not exceed 100 characters.",
    };
  }

  if (description.length > 2000) {
    return {
      success: false,
      message: "The description must not exceed 2,000 characters.",
    };
  }

  if (
    typeof sortOrder !== "number" ||
    !Number.isInteger(sortOrder) ||
    sortOrder < 0
  ) {
    return {
      success: false,
      message: "Display order must be a whole number of zero or greater.",
    };
  }

  // 4. Generate slug
  const slug = createSlug(name);

  if (!slug) {
    return {
      success: false,
      message: "Please provide a category name that can form a valid URL.",
    };
  }

  try {
    // 5. Create category and audit log in one transaction
    const category = await prisma.$transaction(async (tx) => {
      // Check whether the slug already exists
      const existingCategory = await tx.healthcareServiceCategory.findUnique({
        where: { slug },
        select: { id: true },
      });

      if (existingCategory) {
        return null;
      }

      // Create category
      const createdCategory = await tx.healthcareServiceCategory.create({
        data: {
          name,
          slug,
          description: description || null,
          sortOrder,
        },
        select: {
          id: true,
        },
      });
      
      // Record the creation in the audit log
      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: "SERVICE_CATEGORY_CREATED",
          entityType: "HealthcareServiceCategory",
          entityId: createdCategory.id,
          newValues: {
            name,
            slug,
            description: description || null,
            sortOrder,
            isActive: false,
          },
        },
      });
      
      return createdCategory;
    });
    
    // 6. Handle an existing category
    if (!category) {
      return {
        success: false,
        message:
          "A category with this name already exists. Please choose another name.",
      };
    }
    
    // 7. Refresh the Healthcare Services page
    revalidatePath("/admin/services");
    
    // 8. Return success
    return {
      success: true,
      message: "Service category created successfully.",
      categoryId: category.id,
    };
  } catch (error) {
    // 9. Handle duplicate slug conflicts
    // This also handles two administrators creating the same
    // category at almost exactly the same time.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        message:
          "A category with this name already exists. Please choose another name.",
      };
    }
    
    // Handle unexpected errors
    console.error("Failed to create service category:", error);
    
    return {
      success: false,
      message: "Unable to create the service category. Please try again.",
    };
  }
}
