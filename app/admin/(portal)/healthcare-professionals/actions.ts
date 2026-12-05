"use server";

import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { revalidatePath } from "next/cache";

import { hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { r2 } from "@/lib/storage/r2";

type CreateProfessionalInput = {
  firstName: string;
  lastName: string;
  jobTitle: string;
  email: string;
  phone: string;
  specialty: string;
  bio: string;
  imageKey?: string | null;
};

type CreateProfessionalResult = {
  success: boolean;
  message: string;
};

async function deleteUploadedImage(imageKey?: string | null) {
  if (!imageKey) return;

  // Only allow deletion of generated professional image keys.
  if (
    !/^healthcare-professionals\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(imageKey)
  ) {
    return;
  }

  const bucket = process.env.R2_BUCKET_NAME;

  if (!bucket) {
    console.error("R2 bucket configuration is missing.");
    return;
  }

  try {
    await r2.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: imageKey,
      }),
    );
  } catch (error) {
    console.error("Failed to clean up uploaded image:", error);
  }
}

export async function createProfessional(
  input: CreateProfessionalInput,
): Promise<CreateProfessionalResult> {
  // 1. Check administrator permissions.
  const canCreate = await hasAdminPermission({
    professionals: ["create"],
  });

  if (!canCreate) {
    await deleteUploadedImage(input.imageKey);

    return {
      success: false,
      message: "You are not authorised to create professionals.",
    };
  }

  // 2. Clean the submitted information.
  const firstName =
    typeof input.firstName === "string" ? input.firstName.trim() : "";

  const lastName =
    typeof input.lastName === "string" ? input.lastName.trim() : "";

  const jobTitle =
    typeof input.jobTitle === "string" ? input.jobTitle.trim() : "";

  const email = typeof input.email === "string" ? input.email.trim() : "";

  const phone = typeof input.phone === "string" ? input.phone.trim() : "";

  const specialty =
    typeof input.specialty === "string" ? input.specialty.trim() : "";

  const bio = typeof input.bio === "string" ? input.bio.trim() : "";

  // 3. Validate required information.
  if (!firstName || !lastName || !jobTitle) {
    await deleteUploadedImage(input.imageKey);

    return {
      success: false,
      message: "First name, last name and job title are required.",
    };
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    await deleteUploadedImage(input.imageKey);

    return {
      success: false,
      message: "Please provide a valid email address.",
    };
  }

  // 4. Save the professional in the database.
  try {
    await prisma.healthcareProfessional.create({
      data: {
        firstName,
        lastName,
        jobTitle,
        email: email || null,
        phone: phone || null,
        specialty: specialty || null,
        bio: bio || null,
        image: input.imageKey || null,
      },
    });

    // 5. Refresh the professionals listing.
    revalidatePath("/admin/healthcare-professionals");

    return {
      success: true,
      message: "Healthcare professional created successfully.",
    };
  } catch (error) {
    console.error("Failed to create healthcare professional:", error);

    await deleteUploadedImage(input.imageKey);

    return {
      success: false,
      message: "Unable to create the professional. Please try again.",
    };
  }
}
