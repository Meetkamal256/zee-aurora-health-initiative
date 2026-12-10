"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type AppointmentMode = "IN_PERSON" | "HOME_VISIT" | "VIRTUAL";

type PricingType =
  | "FIXED_PRICE"
  | "STARTING_PRICE"
  | "PRICE_ON_REQUEST"
  | "NO_PRICE_DISPLAY";

export type UpdateHealthcareServiceInput = {
  name: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  defaultDurationMinutes: number | null;
  bufferMinutes: number;
  appointmentModes: AppointmentMode[];
  pricingType: PricingType;
  priceAmount: string | null;
  preAppointmentInstructions: string;
  sortOrder: number;
};

type UpdateHealthcareServiceResult = {
  success: boolean;
  message: string;
};

const validAppointmentModes: AppointmentMode[] = [
  "IN_PERSON",
  "HOME_VISIT",
  "VIRTUAL",
];

const validPricingTypes: PricingType[] = [
  "FIXED_PRICE",
  "STARTING_PRICE",
  "PRICE_ON_REQUEST",
  "NO_PRICE_DISPLAY",
];

export async function updateHealthcareService(
  serviceId: string,
  input: UpdateHealthcareServiceInput,
): Promise<UpdateHealthcareServiceResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be signed in to update healthcare services.",
    };
  }

  // 2. Check update permission.
  const canUpdateServices = await hasAdminPermission({
    services: ["update"],
  });

  if (!canUpdateServices) {
    return {
      success: false,
      message: "You are not authorised to update healthcare services.",
    };
  }

  // 3. Validate the service ID.
  if (typeof serviceId !== "string" || !serviceId.trim()) {
    return {
      success: false,
      message: "A valid service ID is required.",
    };
  }

  // 4. Clean and validate submitted information.
  const name = typeof input?.name === "string" ? input.name.trim() : "";

  const categoryId =
    typeof input?.categoryId === "string" ? input.categoryId.trim() : "";

  const shortDescription =
    typeof input?.shortDescription === "string"
      ? input.shortDescription.trim()
      : "";

  const description =
    typeof input?.description === "string" ? input.description.trim() : "";

  const preAppointmentInstructions =
    typeof input?.preAppointmentInstructions === "string"
      ? input.preAppointmentInstructions.trim()
      : "";

  const defaultDurationMinutes = input?.defaultDurationMinutes;
  const bufferMinutes = input?.bufferMinutes;
  const appointmentModes = input?.appointmentModes;
  const pricingType = input?.pricingType;
  const priceAmount = input?.priceAmount;
  const sortOrder = input?.sortOrder;

  if (!name || name.length > 150) {
    return {
      success: false,
      message: "Service name is required and must not exceed 150 characters.",
    };
  }

  if (!categoryId) {
    return {
      success: false,
      message: "Please select a service category.",
    };
  }

  if (shortDescription.length > 300) {
    return {
      success: false,
      message: "Short description must not exceed 300 characters.",
    };
  }

  if (description.length > 5000) {
    return {
      success: false,
      message: "Description must not exceed 5,000 characters.",
    };
  }

  if (preAppointmentInstructions.length > 2000) {
    return {
      success: false,
      message: "Pre-appointment instructions must not exceed 2,000 characters.",
    };
  }

  if (
    defaultDurationMinutes !== null &&
    (!Number.isInteger(defaultDurationMinutes) || defaultDurationMinutes <= 0)
  ) {
    return {
      success: false,
      message: "Default duration must be a positive whole number.",
    };
  }

  if (!Number.isInteger(bufferMinutes) || bufferMinutes < 0) {
    return {
      success: false,
      message: "Buffer time must be a non-negative whole number.",
    };
  }

  if (!Number.isInteger(sortOrder) || sortOrder < 0) {
    return {
      success: false,
      message: "Display order must be a non-negative whole number.",
    };
  }

  if (
    !Array.isArray(appointmentModes) ||
    !appointmentModes.every((mode) => validAppointmentModes.includes(mode)) ||
    new Set(appointmentModes).size !== appointmentModes.length
  ) {
    return {
      success: false,
      message: "Please select valid appointment modes.",
    };
  }

  if (!validPricingTypes.includes(pricingType)) {
    return {
      success: false,
      message: "Please select a valid pricing type.",
    };
  }

  const requiresPrice =
    pricingType === "FIXED_PRICE" || pricingType === "STARTING_PRICE";

  let cleanedPriceAmount: string | null = null;

  if (requiresPrice) {
    if (
      typeof priceAmount !== "string" ||
      !/^\d+(\.\d{1,2})?$/.test(priceAmount.trim())
    ) {
      return {
        success: false,
        message: "Please enter a valid price with up to two decimal places.",
      };
    }

    const parsedPrice = Number(priceAmount);

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return {
        success: false,
        message: "Price must be a valid amount greater than zero.",
      };
    }

    cleanedPriceAmount = priceAmount.trim();
  } else if (priceAmount !== null && priceAmount !== "") {
    return {
      success: false,
      message: "A price amount is not allowed for the selected pricing type.",
    };
  }

  try {
    // 5. Update the service, appointment modes and audit log atomically.
    const result = await prisma.$transaction(async (tx) => {
      const service = await tx.healthcareService.findUnique({
        where: {
          id: serviceId,
        },
        select: {
          id: true,
          categoryId: true,
          name: true,
          shortDescription: true,
          description: true,
          defaultDurationMinutes: true,
          bufferMinutes: true,
          pricingType: true,
          priceAmount: true,
          preAppointmentInstructions: true,
          sortOrder: true,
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
        },
      });

      if (!service) {
        return {
          kind: "not-found" as const,
        };
      }

      // 6. Confirm the selected category exists.
      const category = await tx.healthcareServiceCategory.findUnique({
        where: {
          id: categoryId,
        },
        select: {
          id: true,
          isActive: true,
        },
      });

      if (!category) {
        return {
          kind: "category-not-found" as const,
        };
      }

      // 7. An inactive category can remain assigned to its existing service,
      // but cannot be newly assigned to another service.
      if (!category.isActive && categoryId !== service.categoryId) {
        return {
          kind: "category-inactive" as const,
        };
      }

      // 8. Prevent duplicate service names, excluding this service.
      const duplicateName = await tx.healthcareService.findFirst({
        where: {
          id: {
            not: service.id,
          },
          name: {
            equals: name,
            mode: "insensitive",
          },
        },
        select: {
          id: true,
        },
      });

      if (duplicateName) {
        return {
          kind: "duplicate-name" as const,
        };
      }

      // 9. Capture previous values for the audit log.
      const previousValues = {
        name: service.name,
        categoryId: service.categoryId,
        shortDescription: service.shortDescription,
        description: service.description,
        defaultDurationMinutes: service.defaultDurationMinutes,
        bufferMinutes: service.bufferMinutes,
        appointmentModes: service.appointmentModes.map((item) => item.mode),
        pricingType: service.pricingType,
        priceAmount: service.priceAmount?.toString() ?? null,
        preAppointmentInstructions: service.preAppointmentInstructions,
        sortOrder: service.sortOrder,
      };

      // 10. Update editable service information only.
      await tx.healthcareService.update({
        where: {
          id: service.id,
        },
        data: {
          name,
          categoryId,
          shortDescription: shortDescription || null,
          description: description || null,
          defaultDurationMinutes,
          bufferMinutes,
          pricingType,
          priceAmount: cleanedPriceAmount,
          preAppointmentInstructions: preAppointmentInstructions || null,
          sortOrder,

          appointmentModes: {
            deleteMany: {},
            create: appointmentModes.map((mode) => ({
              mode,
            })),
          },
        },
      });

      // 11. Record the changes in the audit log.
      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: "HEALTHCARE_SERVICE_UPDATED",
          entityType: "HealthcareService",
          entityId: service.id,
          previousValues,
          newValues: {
            name,
            categoryId,
            shortDescription: shortDescription || null,
            description: description || null,
            defaultDurationMinutes,
            bufferMinutes,
            appointmentModes,
            pricingType,
            priceAmount: cleanedPriceAmount,
            preAppointmentInstructions: preAppointmentInstructions || null,
            sortOrder,
          },
        },
      });

      return {
        kind: "success" as const,
      };
    });

    // 12. Handle transaction results.
    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The healthcare service was not found.",
      };
    }

    if (result.kind === "category-not-found") {
      return {
        success: false,
        message: "The selected service category could not be found.",
      };
    }

    if (result.kind === "category-inactive") {
      return {
        success: false,
        message:
          "You cannot assign a different inactive category to this service.",
      };
    }

    if (result.kind === "duplicate-name") {
      return {
        success: false,
        message:
          "Another healthcare service already uses this name. Please choose a different name.",
      };
    }

    // 13. Refresh relevant admin pages.
    revalidatePath("/admin/services");
    revalidatePath(`/admin/services/${serviceId}/edit`);

    return {
      success: true,
      message: "Healthcare service updated successfully.",
    };
  } catch (error) {
    console.error("Failed to update healthcare service:", error);

    return {
      success: false,
      message: "Unable to update the healthcare service. Please try again.",
    };
  }
}
