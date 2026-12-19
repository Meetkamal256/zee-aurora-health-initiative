"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type LocationType = "CLINIC" | "HOSPITAL" | "HEALTHCARE_CENTRE" | "OTHER";

type UpdateLocationInput = {
  id: string;
  name: string;
  type: LocationType;
  description?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  country: string;
  postalCode?: string;
  phone?: string;
  email?: string;
};

type UpdateLocationResult = {
  success: boolean;
  message: string;
};

const LOCATION_TYPES: LocationType[] = [
  "CLINIC",
  "HOSPITAL",
  "HEALTHCARE_CENTRE",
  "OTHER",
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

export async function updateLocation(
  input: UpdateLocationInput,
): Promise<UpdateLocationResult> {
  // 1. Check authentication.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to update a healthcare location.",
    };
  }

  // 2. Check permission.
  const canUpdate = await hasAdminPermission({
    locations: ["update"],
  });

  if (!canUpdate) {
    return {
      success: false,
      message: "You are not authorised to update healthcare locations.",
    };
  }

  // 3. Validate the location ID.
  const id = typeof input?.id === "string" ? input.id.trim() : "";

  if (!id) {
    return {
      success: false,
      message: "A valid healthcare location ID is required.",
    };
  }

  // 4. Extract and validate input.
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const description =
    typeof input?.description === "string" ? input.description.trim() : "";
  const addressLine1 =
    typeof input?.addressLine1 === "string" ? input.addressLine1.trim() : "";
  const addressLine2 =
    typeof input?.addressLine2 === "string" ? input.addressLine2.trim() : "";
  const city = typeof input?.city === "string" ? input.city.trim() : "";
  const state = typeof input?.state === "string" ? input.state.trim() : "";
  const country =
    typeof input?.country === "string" ? input.country.trim() : "";
  const postalCode =
    typeof input?.postalCode === "string" ? input.postalCode.trim() : "";
  const phone = typeof input?.phone === "string" ? input.phone.trim() : "";
  const email = typeof input?.email === "string" ? input.email.trim() : "";
  const type = input?.type;

  if (!name) {
    return { success: false, message: "Please provide a location name." };
  }

  if (name.length > 150) {
    return {
      success: false,
      message: "The location name must not exceed 150 characters.",
    };
  }

  if (!LOCATION_TYPES.includes(type)) {
    return {
      success: false,
      message: "Please select a valid location type.",
    };
  }

  if (description.length > 2000) {
    return {
      success: false,
      message: "The description must not exceed 2,000 characters.",
    };
  }

  if (!addressLine1) {
    return {
      success: false,
      message: "Please provide the first address line.",
    };
  }

  if (addressLine1.length > 200 || addressLine2.length > 200) {
    return {
      success: false,
      message: "Address lines must not exceed 200 characters.",
    };
  }

  if (!city || !state || !country) {
    return {
      success: false,
      message: "Please provide the city, state and country.",
    };
  }

  if (city.length > 100 || state.length > 100 || country.length > 100) {
    return {
      success: false,
      message: "City, state and country must not exceed 100 characters.",
    };
  }

  if (postalCode.length > 30) {
    return {
      success: false,
      message: "The postal code must not exceed 30 characters.",
    };
  }

  if (phone.length > 30) {
    return {
      success: false,
      message: "The phone number must not exceed 30 characters.",
    };
  }

  if (email.length > 254) {
    return {
      success: false,
      message: "The email address must not exceed 254 characters.",
    };
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      success: false,
      message: "Please provide a valid email address.",
    };
  }

  // 5. Generate slug.
  const slug = createSlug(name);

  if (!slug) {
    return {
      success: false,
      message: "Please provide a location name that can form a valid URL.",
    };
  }

  try {
    // 6. Update the location and audit log in one transaction.
    const result = await prisma.$transaction(async (tx) => {
      const existingLocation = await tx.healthcareLocation.findUnique({
        where: { id },
      });

      if (!existingLocation) {
        return { error: "NOT_FOUND" as const };
      }

      const duplicateSlug = await tx.healthcareLocation.findFirst({
        where: {
          slug,
          id: { not: id },
        },
        select: { id: true },
      });

      if (duplicateSlug) {
        return { error: "DUPLICATE_SLUG" as const };
      }

      const updatedLocation = await tx.healthcareLocation.update({
        where: { id },
        data: {
          name,
          slug,
          type,
          description: description || null,
          addressLine1,
          addressLine2: addressLine2 || null,
          city,
          state,
          country,
          postalCode: postalCode || null,
          phone: phone || null,
          email: email || null,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: "HEALTHCARE_LOCATION_UPDATED",
          entityType: "HealthcareLocation",
          entityId: id,
          previousValues: {
            name: existingLocation.name,
            slug: existingLocation.slug,
            type: existingLocation.type,
            description: existingLocation.description,
            addressLine1: existingLocation.addressLine1,
            addressLine2: existingLocation.addressLine2,
            city: existingLocation.city,
            state: existingLocation.state,
            country: existingLocation.country,
            postalCode: existingLocation.postalCode,
            phone: existingLocation.phone,
            email: existingLocation.email,
          },
          newValues: {
            name: updatedLocation.name,
            slug: updatedLocation.slug,
            type: updatedLocation.type,
            description: updatedLocation.description,
            addressLine1: updatedLocation.addressLine1,
            addressLine2: updatedLocation.addressLine2,
            city: updatedLocation.city,
            state: updatedLocation.state,
            country: updatedLocation.country,
            postalCode: updatedLocation.postalCode,
            phone: updatedLocation.phone,
            email: updatedLocation.email,
          },
        },
      });

      return { location: updatedLocation };
    });

    if ("error" in result) {
      if (result.error === "NOT_FOUND") {
        return {
          success: false,
          message: "The healthcare location could not be found.",
        };
      }

      return {
        success: false,
        message:
          "A healthcare location with this name already exists. Please choose another name.",
      };
    }

    // 7. Refresh the locations and details pages.
    revalidatePath("/admin/locations");
    revalidatePath(`/admin/locations/${id}`);
    revalidatePath(`/admin/locations/${id}/edit`);

    return {
      success: true,
      message: "Healthcare location updated successfully.",
    };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        message:
          "A healthcare location with this name already exists. Please choose another name.",
      };
    }

    console.error("Failed to update healthcare location:", error);

    return {
      success: false,
      message: "Unable to update the healthcare location. Please try again.",
    };
  }
}
