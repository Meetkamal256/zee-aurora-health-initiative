"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type AppointmentMode = "IN_PERSON" | "HOME_VISIT" | "VIRTUAL";

type ServicePricingType =
  | "FIXED_PRICE"
  | "STARTING_PRICE"
  | "PRICE_ON_REQUEST"
  | "NO_PRICE_DISPLAY";

type CreateHealthcareServiceInput = {
  name: string;
  categoryId: string;
  shortDescription?: string;
  description?: string;
  defaultDurationMinutes?: number | null;
  bufferMinutes?: number;
  appointmentModes?: AppointmentMode[];
  pricingType?: ServicePricingType;
  priceAmount?: string | null;
  preAppointmentInstructions?: string;
  sortOrder?: number;
};

type CreateHealthcareServiceResult = {
  success: boolean;
  message: string;
  serviceId?: string;
};

const APPOINTMENT_MODES: AppointmentMode[] = [
  "IN_PERSON",
  "HOME_VISIT",
  "VIRTUAL",
];

const PRICING_TYPES: ServicePricingType[] = [
  "FIXED_PRICE",
  "STARTING_PRICE",
  "PRICE_ON_REQUEST",
  "NO_PRICE_DISPLAY",
];

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function createHealthcareService(
  input: CreateHealthcareServiceInput,
): Promise<CreateHealthcareServiceResult> {
  // 1. Check authentication
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to create a healthcare service.",
    };
  }

  // 2. Check authorization
  const canCreate = await hasAdminPermission({
    services: ["create"],
  });

  if (!canCreate) {
    return {
      success: false,
      message: "You are not authorised to create healthcare services.",
    };
  }

  // 3. Extract and validate input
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

  const defaultDurationMinutes = input?.defaultDurationMinutes ?? null;
  const bufferMinutes = input?.bufferMinutes ?? 0;
  const appointmentModes = input?.appointmentModes ?? [];
  const pricingType = input?.pricingType ?? "NO_PRICE_DISPLAY";
  const priceAmount = input?.priceAmount?.trim() || null;
  const sortOrder = input?.sortOrder ?? 0;

  if (!name) {
    return {
      success: false,
      message: "Please provide a service name.",
    };
  }

  if (name.length > 150) {
    return {
      success: false,
      message: "The service name must not exceed 150 characters.",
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
      message: "The short description must not exceed 300 characters.",
    };
  }

  if (description.length > 5000) {
    return {
      success: false,
      message: "The description must not exceed 5,000 characters.",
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
      message: "Duration must be a positive whole number of minutes.",
    };
  }

  if (!Number.isInteger(bufferMinutes) || bufferMinutes < 0) {
    return {
      success: false,
      message: "Buffer time must be a whole number of zero or greater.",
    };
  }

  if (!Number.isInteger(sortOrder) || sortOrder < 0) {
    return {
      success: false,
      message: "Display order must be a whole number of zero or greater.",
    };
  }

  if (
    !Array.isArray(appointmentModes) ||
    appointmentModes.some((mode) => !APPOINTMENT_MODES.includes(mode)) ||
    new Set(appointmentModes).size !== appointmentModes.length
  ) {
    return {
      success: false,
      message: "Please select valid appointment modes.",
    };
  }

  if (!PRICING_TYPES.includes(pricingType)) {
    return {
      success: false,
      message: "Please select a valid pricing type.",
    };
  }

  // 4. Validate optional price
  if (priceAmount !== null) {
    const validPrice =
      /^\d+(\.\d{1,2})?$/.test(priceAmount) &&
      Number.isFinite(Number(priceAmount)) &&
      Number(priceAmount) >= 0;

    if (!validPrice) {
      return {
        success: false,
        message: "Please enter a valid price amount.",
      };
    }

    if (pricingType !== "FIXED_PRICE" && pricingType !== "STARTING_PRICE") {
      return {
        success: false,
        message:
          "A price amount can only be entered for fixed-price or starting-price services.",
      };
    }
  }

  if (
    (pricingType === "FIXED_PRICE" || pricingType === "STARTING_PRICE") &&
    priceAmount === null
  ) {
    return {
      success: false,
      message: "Please provide the price amount for this pricing type.",
    };
  }

  // 5. Generate slug
  const slug = createSlug(name);

  if (!slug) {
    return {
      success: false,
      message: "Please provide a service name that can form a valid URL.",
    };
  }

  try {
    // 6. Create service and audit log in one transaction
    const service = await prisma.$transaction(async (tx) => {
      // Check whether the category exists and is active
      const existingCategory = await tx.healthcareServiceCategory.findUnique({
        where: { id: categoryId },
        select: {
          id: true,
          isActive: true,
        },
      });

      if (!existingCategory) {
        return { error: "CATEGORY_NOT_FOUND" as const };
      }

      if (!existingCategory.isActive) {
        return { error: "CATEGORY_INACTIVE" as const };
      }

      // Check whether the slug already exists
      const existingService = await tx.healthcareService.findUnique({
        where: { slug },
        select: { id: true },
      });

      if (existingService) {
        return { error: "DUPLICATE_SLUG" as const };
      }

      // Create the healthcare service
      const createdService = await tx.healthcareService.create({
        data: {
          name,
          slug,
          categoryId,
          shortDescription: shortDescription || null,
          description: description || null,
          defaultDurationMinutes,
          bufferMinutes,
          preAppointmentInstructions: preAppointmentInstructions || null,
          pricingType,
          priceAmount,
          currency: "NGN",
          sortOrder,

          // New services require operational review
          eligibilityStatus: "PENDING_REVIEW",
          isActive: false,
          acceptsAppointments: false,

          // Create supported appointment modes
          appointmentModes: {
            create: appointmentModes.map((mode) => ({
              mode,
            })),
          },
        },
        select: {
          id: true,
        },
      });

      // Record the creation in the audit log
      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: "HEALTHCARE_SERVICE_CREATED",
          entityType: "HealthcareService",
          entityId: createdService.id,
          newValues: {
            name,
            slug,
            categoryId,
            shortDescription: shortDescription || null,
            description: description || null,
            defaultDurationMinutes,
            bufferMinutes,
            appointmentModes,
            pricingType,
            priceAmount,
            currency: "NGN",
            preAppointmentInstructions: preAppointmentInstructions || null,
            sortOrder,
            eligibilityStatus: "PENDING_REVIEW",
            isActive: false,
            acceptsAppointments: false,
          },
        },
      });

      return { service: createdService };
    });

    // 7. Handle expected errors
    if ("error" in service) {
      if (service.error === "CATEGORY_NOT_FOUND") {
        return {
          success: false,
          message: "The selected service category could not be found.",
        };
      }

      if (service.error === "CATEGORY_INACTIVE") {
        return {
          success: false,
          message:
            "This category is inactive. Please select an active category.",
        };
      }

      return {
        success: false,
        message:
          "A service with this name already exists. Please choose another name.",
      };
    }

    // 8. Refresh the Healthcare Services page
    revalidatePath("/admin/services");

    // 9. Return success
    return {
      success: true,
      message: "Healthcare service created successfully.",
      serviceId: service.service.id,
    };
  } catch (error) {
    // Handle duplicate slug conflicts
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        message:
          "A service with this name already exists. Please choose another name.",
      };
    }

    // Handle unexpected errors
    console.error("Failed to create healthcare service:", error);

    return {
      success: false,
      message: "Unable to create the healthcare service. Please try again.",
    };
  }
}
