"use server";

import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { revalidatePath } from "next/cache";

import { evaluateProfessionalEligibility } from "./lib/evaluate-professional-eligibility";

import {
  getAdminSession,
  hasAdminPermission,
  hasAdminPermissionForRole,
} from "@/lib/auth/session";

import { prisma } from "@/lib/db/prisma";

import { r2, r2Private, PRIVATE_CREDENTIALS_BUCKET } from "@/lib/storage/r2";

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

type CreateCredentialInput = {
  professionalId: string;
  credentialName: string;
  credentialType: string;
  issuingBody: string;
  registrationNumber?: string;
  issueDate?: string;
  expiryDate?: string;
};

type CreateCredentialResult = {
  success: boolean;
  message: string;
  credentialId?: string;
};

type UploadCredentialDocumentResult = {
  success: boolean;
  message: string;
  documentId?: string;
};

const credentialTypes = [
  "DEGREE",
  "PROFESSIONAL_LICENSE",
  "SPECIALIST_CERTIFICATION",
  "TRAINING_CERTIFICATE",
  "OTHER",
] as const;

const MAX_CREDENTIAL_FILE_SIZE = 10 * 1024 * 1024;

const allowedCredentialFiles = {
  "application/pdf": {
    extension: "pdf",
    signature: [0x25, 0x50, 0x44, 0x46],
  },
  "image/jpeg": {
    extension: "jpg",
    signature: [0xff, 0xd8, 0xff],
  },
  "image/png": {
    extension: "png",
    signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  },
} as const;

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

function parseDateOnly(value?: string) {
  if (!value) return null;
  
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }
  
  return date;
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

type UpdateProfessionalProfileInput = {
  professionalId: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  email: string;
  phone: string;
  specialty: string;
  bio: string;
  imageKey?: string | null;
};

type UpdateProfessionalProfileResult = {
  success: boolean;
  message: string;
};

export async function updateProfessionalProfile(
  input: UpdateProfessionalProfileInput,
): Promise<UpdateProfessionalProfileResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();

  if (!session) {
    await deleteUploadedImage(input?.imageKey);

    return {
      success: false,
      message: "You must be logged in to update professional profiles.",
    };
  }

  // 2. Check profile update permission.
  const role = session.user.role as
    | "superadmin"
    | "admin"
    | "appointmentManager"
    | "contentManager";

  const canUpdate = await hasAdminPermissionForRole(role, {
    professionals: ["update"],
  });

  if (!canUpdate) {
    await deleteUploadedImage(input?.imageKey);

    return {
      success: false,
      message: "You are not authorised to update professional profiles.",
    };
  }

  // 3. Clean the submitted information.
  const professionalId =
    typeof input?.professionalId === "string"
      ? input.professionalId.trim()
      : "";

  const firstName =
    typeof input?.firstName === "string" ? input.firstName.trim() : "";

  const lastName =
    typeof input?.lastName === "string" ? input.lastName.trim() : "";

  const jobTitle =
    typeof input?.jobTitle === "string" ? input.jobTitle.trim() : "";

  const email = typeof input?.email === "string" ? input.email.trim() : "";

  const phone = typeof input?.phone === "string" ? input.phone.trim() : "";

  const specialty =
    typeof input?.specialty === "string" ? input.specialty.trim() : "";

  const bio = typeof input?.bio === "string" ? input.bio.trim() : "";

  const imageKey =
    typeof input?.imageKey === "string" ? input.imageKey.trim() : "";

  // 4. Validate the submitted information.
  if (!professionalId) {
    await deleteUploadedImage(imageKey);

    return {
      success: false,
      message: "A valid professional ID is required.",
    };
  }

  if (!firstName || !lastName || !jobTitle) {
    await deleteUploadedImage(imageKey);

    return {
      success: false,
      message: "First name, last name and job title are required.",
    };
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    await deleteUploadedImage(imageKey);

    return {
      success: false,
      message: "Please provide a valid email address.",
    };
  }

  if (
    imageKey &&
    !/^healthcare-professionals\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(imageKey)
  ) {
    return {
      success: false,
      message: "The uploaded professional image is invalid.",
    };
  }

  try {
    // 5. Update the profile and record the changes atomically.
    const result = await prisma.$transaction(async (tx) => {
      const professional = await tx.healthcareProfessional.findUnique({
        where: { id: professionalId },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
          email: true,
          phone: true,
          specialty: true,
          bio: true,
          image: true,
        },
      });

      if (!professional) {
        return { kind: "not-found" as const };
      }

      const newImageKey = imageKey || professional.image;

      const hasChanges =
        professional.firstName !== firstName ||
        professional.lastName !== lastName ||
        professional.jobTitle !== jobTitle ||
        professional.email !== (email || null) ||
        professional.phone !== (phone || null) ||
        professional.specialty !== (specialty || null) ||
        professional.bio !== (bio || null) ||
        professional.image !== newImageKey;

      if (!hasChanges) {
        return { kind: "unchanged" as const };
      }

      await tx.healthcareProfessional.update({
        where: { id: professional.id },
        data: {
          firstName,
          lastName,
          jobTitle,
          email: email || null,
          phone: phone || null,
          specialty: specialty || null,
          bio: bio || null,
          ...(imageKey ? { image: imageKey } : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: "PROFESSIONAL_PROFILE_UPDATED",
          entityType: "HealthcareProfessional",
          entityId: professional.id,
          previousValues: {
            firstName: professional.firstName,
            lastName: professional.lastName,
            jobTitle: professional.jobTitle,
            email: professional.email,
            phone: professional.phone,
            specialty: professional.specialty,
            bio: professional.bio,
            image: professional.image,
          },
          newValues: {
            firstName,
            lastName,
            jobTitle,
            email: email || null,
            phone: phone || null,
            specialty: specialty || null,
            bio: bio || null,
            image: newImageKey,
          },
        },
      });

      return {
        kind: "success" as const,
        previousImageKey: professional.image,
        newImageKey,
      };
    });

    // 6. Handle the transaction result.
    if (result.kind === "not-found") {
      await deleteUploadedImage(imageKey);

      return {
        success: false,
        message: "The healthcare professional was not found.",
      };
    }

    if (result.kind === "unchanged") {
      return {
        success: true,
        message: "No changes were made to the professional profile.",
      };
    }

    // 7. Delete the previous image only after the database update succeeds.
    if (
      imageKey &&
      result.previousImageKey &&
      result.previousImageKey !== result.newImageKey
    ) {
      await deleteUploadedImage(result.previousImageKey);
    }

    // 8. Refresh the professionals list and details page.
    revalidatePath("/admin/healthcare-professionals");
    revalidatePath(`/admin/healthcare-professionals/${professionalId}`);

    return {
      success: true,
      message: "Healthcare professional profile updated successfully.",
    };
  } catch (error) {
    console.error("Failed to update healthcare professional profile:", error);

    // The previous database image remains untouched if the transaction fails.
    await deleteUploadedImage(imageKey);

    return {
      success: false,
      message: "Unable to update the professional profile. Please try again.",
    };
  }
}

export async function createCredential(
  input: CreateCredentialInput,
): Promise<CreateCredentialResult> {
  // 1. Check credential creation permission.
  const canCreate = await hasAdminPermission({
    credentials: ["create"],
  });

  if (!canCreate) {
    return {
      success: false,
      message: "You are not authorised to create credentials.",
    };
  }

  // 2. Clean the submitted information.
  const professionalId =
    typeof input?.professionalId === "string"
      ? input.professionalId.trim()
      : "";

  const credentialName =
    typeof input?.credentialName === "string"
      ? input.credentialName.trim()
      : "";

  const issuingBody =
    typeof input?.issuingBody === "string" ? input.issuingBody.trim() : "";

  const registrationNumber =
    typeof input?.registrationNumber === "string"
      ? input.registrationNumber.trim()
      : "";

  // 3. Validate required fields.
  if (!professionalId || !credentialName || !issuingBody) {
    return {
      success: false,
      message: "Credential name and issuing body are required.",
    };
  }

  if (
    typeof input.credentialType !== "string" ||
    !credentialTypes.some((type) => type === input.credentialType)
  ) {
    return {
      success: false,
      message: "Please select a valid credential type.",
    };
  }

  // 4. Validate the dates.
  const issueDate = parseDateOnly(input.issueDate);
  const expiryDate = parseDateOnly(input.expiryDate);

  if (input.issueDate && !issueDate) {
    return {
      success: false,
      message: "Please provide a valid issue date.",
    };
  }

  if (input.expiryDate && !expiryDate) {
    return {
      success: false,
      message: "Please provide a valid expiry date.",
    };
  }

  if (issueDate && expiryDate && expiryDate < issueDate) {
    return {
      success: false,
      message: "Expiry date cannot be earlier than the issue date.",
    };
  }

  try {
    // 5. Confirm that the professional exists.
    const professional = await prisma.healthcareProfessional.findUnique({
      where: { id: professionalId },
      select: { id: true },
    });

    if (!professional) {
      return {
        success: false,
        message: "The selected healthcare professional was not found.",
      };
    }

    // 6. Create the credential.
    const credential = await prisma.professionalCredential.create({
      data: {
        professionalId,
        credentialName,
        credentialType:
          input.credentialType as (typeof credentialTypes)[number],
        issuingBody,
        registrationNumber: registrationNumber || null,
        issueDate,
        expiryDate,
      },
    });

    // 7. Refresh the professional's details page.
    revalidatePath(`/admin/healthcare-professionals/${professionalId}`);

    return {
      success: true,
      message: "Credential created successfully.",
      credentialId: credential.id,
    };
  } catch (error) {
    console.error("Failed to create credential:", error);

    return {
      success: false,
      message: "Unable to create the credential. Please try again.",
    };
  }
}

type UpdateCredentialInput = {
  credentialId: string;
  credentialName: string;
  credentialType: string;
  issuingBody: string;
  registrationNumber?: string;
  issueDate?: string;
  expiryDate?: string;
};

type UpdateCredentialResult = {
  success: boolean;
  message: string;
};

export async function updateCredential(
  input: UpdateCredentialInput,
): Promise<UpdateCredentialResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to update credentials.",
    };
  }

  // 2. Check credential update permission.
  const canUpdate = await hasAdminPermission({
    credentials: ["update"],
  });

  if (!canUpdate) {
    return {
      success: false,
      message: "You are not authorised to update credentials.",
    };
  }

  // 3. Clean the submitted information.
  const credentialId =
    typeof input?.credentialId === "string" ? input.credentialId.trim() : "";

  const credentialName =
    typeof input?.credentialName === "string"
      ? input.credentialName.trim()
      : "";

  const issuingBody =
    typeof input?.issuingBody === "string" ? input.issuingBody.trim() : "";

  const registrationNumber =
    typeof input?.registrationNumber === "string"
      ? input.registrationNumber.trim()
      : "";

  // 4. Validate required fields.
  if (!credentialId || !credentialName || !issuingBody) {
    return {
      success: false,
      message: "Credential name and issuing body are required.",
    };
  }

  if (
    typeof input.credentialType !== "string" ||
    !credentialTypes.some((type) => type === input.credentialType)
  ) {
    return {
      success: false,
      message: "Please select a valid credential type.",
    };
  }

  // 5. Validate the dates.
  const issueDate = parseDateOnly(input.issueDate);
  const expiryDate = parseDateOnly(input.expiryDate);

  if (input.issueDate && !issueDate) {
    return {
      success: false,
      message: "Please provide a valid issue date.",
    };
  }

  if (input.expiryDate && !expiryDate) {
    return {
      success: false,
      message: "Please provide a valid expiry date.",
    };
  }

  if (issueDate && expiryDate && expiryDate < issueDate) {
    return {
      success: false,
      message: "Expiry date cannot be earlier than the issue date.",
    };
  }

  try {
    // 6. Find the credential and perform the update.
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.professionalCredential.findUnique({
        where: { id: credentialId },
      });

      if (!existing) {
        return { kind: "not-found" as const };
      }

      // 7. Prevent editing revoked or suspended credentials.
      if (
        existing.verificationStatus === "REVOKED" ||
        existing.verificationStatus === "SUSPENDED"
      ) {
        return { kind: "locked" as const };
      }

      // 8. Check whether any credential information actually changed.
      const hasChanged =
        existing.credentialName !== credentialName ||
        existing.credentialType !== input.credentialType ||
        existing.issuingBody !== issuingBody ||
        existing.registrationNumber !== (registrationNumber || null) ||
        existing.issueDate?.getTime() !== issueDate?.getTime() ||
        existing.expiryDate?.getTime() !== expiryDate?.getTime();

      if (!hasChanged) {
        return { kind: "unchanged" as const };
      }

      // 9. Reset VERIFIED credentials to PENDING after an edit.
      const newVerificationStatus =
        existing.verificationStatus === "VERIFIED"
          ? "PENDING"
          : existing.verificationStatus;

      const updated = await tx.professionalCredential.update({
        where: { id: credentialId },
        data: {
          credentialName,
          credentialType:
            input.credentialType as (typeof credentialTypes)[number],
          issuingBody,
          registrationNumber: registrationNumber || null,
          issueDate,
          expiryDate,
          verificationStatus: newVerificationStatus,
        },
      });

      // 10. Record the changes in the audit log.
      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: "CREDENTIAL_UPDATED",
          entityType: "ProfessionalCredential",
          entityId: credentialId,
          previousValues: {
            credentialName: existing.credentialName,
            credentialType: existing.credentialType,
            issuingBody: existing.issuingBody,
            registrationNumber: existing.registrationNumber,
            issueDate: existing.issueDate?.toISOString() ?? null,
            expiryDate: existing.expiryDate?.toISOString() ?? null,
            verificationStatus: existing.verificationStatus,
          },
          newValues: {
            credentialName: updated.credentialName,
            credentialType: updated.credentialType,
            issuingBody: updated.issuingBody,
            registrationNumber: updated.registrationNumber,
            issueDate: updated.issueDate?.toISOString() ?? null,
            expiryDate: updated.expiryDate?.toISOString() ?? null,
            verificationStatus: updated.verificationStatus,
          },
        },
      });

      return {
        kind: "updated" as const,
        professionalId: existing.professionalId,
      };
    });

    // 11. Handle the transaction result.
    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The credential was not found.",
      };
    }

    if (result.kind === "locked") {
      return {
        success: false,
        message: "Revoked and suspended credentials cannot be edited.",
      };
    }

    if (result.kind === "unchanged") {
      return {
        success: true,
        message: "No changes were made to the credential.",
      };
    }

    // 12. Refresh the professional's details page.
    revalidatePath(`/admin/healthcare-professionals/${result.professionalId}`);

    return {
      success: true,
      message: "Credential updated successfully.",
    };
  } catch (error) {
    console.error("Failed to update credential:", error);

    return {
      success: false,
      message: "Unable to update the credential. Please try again.",
    };
  }
}

export async function uploadCredentialDocument(
  formData: FormData,
): Promise<UploadCredentialDocumentResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to upload documents.",
    };
  }

  // 2. Check upload permission.
  const role = session.user.role as
    | "superadmin"
    | "admin"
    | "appointmentManager"
    | "contentManager";

  const canUpload = await hasAdminPermissionForRole(role, {
    credentials: ["upload"],
  });

  if (!canUpload) {
    return {
      success: false,
      message: "You are not authorised to upload credential documents.",
    };
  }

  // 3. Retrieve submitted values.
  const credentialId = formData.get("credentialId");
  const file = formData.get("file");

  if (
    typeof credentialId !== "string" ||
    !credentialId.trim() ||
    !(file instanceof File) ||
    file.size === 0
  ) {
    return {
      success: false,
      message: "Please select a document to upload.",
    };
  }

  // 4. Validate file size.
  if (file.size > MAX_CREDENTIAL_FILE_SIZE) {
    return {
      success: false,
      message: "The document must not exceed 10 MB.",
    };
  }

  // 5. Validate the declared file type.
  const fileConfiguration =
    allowedCredentialFiles[file.type as keyof typeof allowedCredentialFiles];

  if (!fileConfiguration) {
    return {
      success: false,
      message: "Only PDF, JPEG and PNG documents are allowed.",
    };
  }

  // 6. Read the file and verify its actual signature.
  const fileBuffer = Buffer.from(await file.arrayBuffer());

  const hasValidSignature = fileConfiguration.signature.every(
    (byte, index) => fileBuffer[index] === byte,
  );

  if (!hasValidSignature) {
    return {
      success: false,
      message: "The file content does not match its declared file type.",
    };
  }

  // 7. Check private storage configuration.
  if (!PRIVATE_CREDENTIALS_BUCKET) {
    console.error("Private credential storage is not configured.");

    return {
      success: false,
      message: "Document storage is currently unavailable.",
    };
  }

  let storageKey: string | null = null;

  // Helper to clean up an uploaded R2 object if database creation fails.
  async function cleanupUploadedDocument() {
    if (!storageKey) return;

    try {
      await r2Private.send(
        new DeleteObjectCommand({
          Bucket: PRIVATE_CREDENTIALS_BUCKET,
          Key: storageKey,
        }),
      );
    } catch (cleanupError) {
      console.error("Failed to clean up credential document:", cleanupError);
    }
  }

  try {
    // 8. Confirm that the credential exists.
    const credential = await prisma.professionalCredential.findUnique({
      where: { id: credentialId.trim() },
      select: {
        id: true,
        professionalId: true,
      },
    });

    if (!credential) {
      return {
        success: false,
        message: "The selected credential was not found.",
      };
    }

    // 9. Generate a unique private storage key.
    const uploadedStorageKey = `credentials/${credential.id}/${crypto.randomUUID()}.${fileConfiguration.extension}`;

    storageKey = uploadedStorageKey;

    // 10. Upload the document to private R2 storage.
    await r2Private.send(
      new PutObjectCommand({
        Bucket: PRIVATE_CREDENTIALS_BUCKET,
        Key: uploadedStorageKey,
        Body: fileBuffer,
        ContentType: file.type,
      }),
    );

    // 11. Determine the next version and create the document.
    const result = await prisma.$transaction(async (tx) => {
      // Prevent multiple pending document uploads for one credential.
      const pendingDocument = await tx.professionalCredentialDocument.findFirst(
        {
          where: {
            credentialId: credential.id,
            reviewStatus: "PENDING_REVIEW",
          },
          select: {
            id: true,
          },
        },
      );

      if (pendingDocument) {
        return {
          kind: "pending" as const,
        };
      }

      // Find the latest version, including previously rejected versions.
      const latestDocument = await tx.professionalCredentialDocument.findFirst({
        where: {
          credentialId: credential.id,
        },
        orderBy: {
          versionNumber: "desc",
        },
        select: {
          id: true,
          versionNumber: true,
        },
      });

      const nextVersionNumber = latestDocument
        ? latestDocument.versionNumber + 1
        : 1;

      // Create the new document version.
      const document = await tx.professionalCredentialDocument.create({
        data: {
          credentialId: credential.id,
          fileName:
            file.name.split(/[\\/]/).pop()?.slice(0, 255) ||
            "credential-document",
          storageKey: uploadedStorageKey,
          mimeType: file.type,
          fileSize: file.size,
          versionNumber: nextVersionNumber,
          previousVersionId: latestDocument?.id ?? null,
          uploadedById: session.user.id,
          reviewStatus: "PENDING_REVIEW",
        },
        select: {
          id: true,
          versionNumber: true,
        },
      });

      return {
        kind: "created" as const,
        document,
      };
    });

    // 12. Handle an existing pending replacement.
    if (result.kind === "pending") {
      await cleanupUploadedDocument();

      return {
        success: false,
        message:
          "A document is already awaiting review for this credential. Please wait until it has been reviewed before uploading another replacement.",
      };
    }

    // 13. Refresh the professional's details page.
    revalidatePath(
      `/admin/healthcare-professionals/${credential.professionalId}`,
    );

    return {
      success: true,
      message: `Credential document uploaded successfully as version ${result.document.versionNumber}.`,
      documentId: result.document.id,
    };
  } catch (error) {
    console.error("Failed to upload credential document:", error);

    // Handle concurrent uploads or unique constraint conflicts.
    const isUniqueConstraintError =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002";

    // 14. Remove the R2 object if database creation failed.
    await cleanupUploadedDocument();

    if (isUniqueConstraintError) {
      return {
        success: false,
        message:
          "Another document upload was completed while you were working. Please refresh and try again.",
      };
    }

    return {
      success: false,
      message: "Unable to upload the document. Please try again.",
    };
  }
}

type ReviewCredentialDocumentResult = {
  success: boolean;
  message: string;
};

export async function reviewCredentialDocument(input: {
  documentId: string;
  status: "ACCEPTED" | "REJECTED";
  notes?: string;
}): Promise<ReviewCredentialDocumentResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to review documents.",
    };
  }

  // 2. Check document review permission.
  const role = session.user.role as
    | "superadmin"
    | "admin"
    | "appointmentManager"
    | "contentManager";

  const canReview = await hasAdminPermissionForRole(role, {
    credentials: ["reviewDocuments"],
  });

  if (!canReview) {
    return {
      success: false,
      message: "You are not authorised to review credential documents.",
    };
  }

  // 3. Validate the submitted information.
  const documentId =
    typeof input?.documentId === "string" ? input.documentId.trim() : "";

  const status = input?.status;
  const notes = typeof input?.notes === "string" ? input.notes.trim() : "";

  if (!documentId) {
    return {
      success: false,
      message: "A valid document ID is required.",
    };
  }

  if (status !== "ACCEPTED" && status !== "REJECTED") {
    return {
      success: false,
      message: "Please select a valid review decision.",
    };
  }

  if (status === "REJECTED" && !notes) {
    return {
      success: false,
      message: "Please provide a reason for rejecting the document.",
    };
  }

  if (notes.length > 2000) {
    return {
      success: false,
      message: "Review notes must not exceed 2,000 characters.",
    };
  }

  try {
    // 4. Perform the review inside a transaction.
    const result = await prisma.$transaction(
      async (tx) => {
        // Find the document and its associated credential.
        const document = await tx.professionalCredentialDocument.findUnique({
          where: { id: documentId },
          select: {
            id: true,
            credentialId: true,
            reviewStatus: true,
            uploadedById: true,
            credential: {
              select: {
                professionalId: true,
              },
            },
          },
        });

        if (!document) {
          return {
            kind: "not-found" as const,
          };
        }

        // Prevent administrators from reviewing their own uploads.
        if (document.uploadedById === session.user.id) {
          return {
            kind: "self-review" as const,
          };
        }

        // Only pending documents can receive a review decision.
        if (document.reviewStatus !== "PENDING_REVIEW") {
          return {
            kind: "already-reviewed" as const,
          };
        }

        // 5. Update the document only if it is still pending.
        const updateResult = await tx.professionalCredentialDocument.updateMany(
          {
            where: {
              id: document.id,
              reviewStatus: "PENDING_REVIEW",
            },
            data: {
              reviewStatus: status,
              reviewedById: session.user.id,
              reviewedAt: new Date(),
              reviewNotes: notes || null,
            },
          },
        );

        // Protect against another administrator reviewing it first.
        if (updateResult.count !== 1) {
          return {
            kind: "already-reviewed" as const,
          };
        }

        // 6. If accepted, supersede all other accepted versions.
        if (status === "ACCEPTED") {
          await tx.professionalCredentialDocument.updateMany({
            where: {
              credentialId: document.credentialId,
              id: {
                not: document.id,
              },
              reviewStatus: "ACCEPTED",
            },
            data: {
              reviewStatus: "SUPERSEDED",
            },
          });
        }

        // 7. Record the review history.
        await tx.credentialDocumentReview.create({
          data: {
            documentId: document.id,
            reviewedById: session.user.id,
            status,
            notes: notes || null,
          },
        });

        return {
          kind: "success" as const,
          professionalId: document.credential.professionalId,
        };
      },
      {
        isolationLevel: "Serializable",
      },
    );

    // 8. Handle transaction outcomes.
    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The credential document was not found.",
      };
    }

    if (result.kind === "self-review") {
      return {
        success: false,
        message: "You cannot review a document you uploaded.",
      };
    }

    if (result.kind === "already-reviewed") {
      return {
        success: false,
        message:
          "This document has already been reviewed or is no longer awaiting review. Please refresh the page.",
      };
    }

    // 9. Refresh the professional's details page.
    revalidatePath(`/admin/healthcare-professionals/${result.professionalId}`);

    return {
      success: true,
      message:
        status === "ACCEPTED"
          ? "Credential document accepted successfully. All previous accepted versions have been superseded."
          : "Credential document rejected successfully. Previous accepted versions remain unchanged.",
    };
  } catch (error) {
    console.error("Failed to review credential document:", error);

    return {
      success: false,
      message: "Unable to review the document. Please try again.",
    };
  }
}

type VerifyCredentialInput = {
  credentialId: string;
  status: "VERIFIED" | "REJECTED" | "REVOKED" | "SUSPENDED";
  verificationMethod:
    | "OFFICIAL_ONLINE_REGISTER"
    | "ISSUING_INSTITUTION"
    | "PROFESSIONAL_BODY"
    | "OTHER";
  verificationReference?: string;
  notes?: string;
};

type VerifyCredentialResult = {
  success: boolean;
  message: string;
};

export async function verifyCredential(
  input: VerifyCredentialInput,
): Promise<VerifyCredentialResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to verify credentials.",
    };
  }

  // 2. Check credential verification permission.
  const role = session.user.role as
    | "superadmin"
    | "admin"
    | "appointmentManager"
    | "contentManager";

  const canVerify = await hasAdminPermissionForRole(role, {
    credentials: ["verify"],
  });

  if (!canVerify) {
    return {
      success: false,
      message: "You are not authorised to verify credentials.",
    };
  }

  // 3. Clean the submitted information.
  const credentialId =
    typeof input?.credentialId === "string" ? input.credentialId.trim() : "";

  const status = input?.status;
  const verificationMethod = input?.verificationMethod;

  const verificationReference =
    typeof input?.verificationReference === "string"
      ? input.verificationReference.trim()
      : "";

  const notes = typeof input?.notes === "string" ? input.notes.trim() : "";

  // 4. Validate the credential ID.
  if (!credentialId) {
    return {
      success: false,
      message: "A valid credential ID is required.",
    };
  }

  // 5. Validate the verification decision.
  const validStatuses = [
    "VERIFIED",
    "REJECTED",
    "REVOKED",
    "SUSPENDED",
  ] as const;

  if (!validStatuses.some((value) => value === status)) {
    return {
      success: false,
      message: "Please select a valid verification decision.",
    };
  }

  // 6. Validate the verification method.
  const validMethods = [
    "OFFICIAL_ONLINE_REGISTER",
    "ISSUING_INSTITUTION",
    "PROFESSIONAL_BODY",
    "OTHER",
  ] as const;

  if (!validMethods.some((value) => value === verificationMethod)) {
    return {
      success: false,
      message: "Please select a valid verification method.",
    };
  }

  // 7. Require a reason for negative decisions.
  if (
    (status === "REJECTED" || status === "REVOKED" || status === "SUSPENDED") &&
    !notes
  ) {
    return {
      success: false,
      message: "Please provide a reason for this decision.",
    };
  }

  // 8. Validate optional field lengths.
  if (verificationReference.length > 500) {
    return {
      success: false,
      message: "The verification reference must not exceed 500 characters.",
    };
  }

  if (notes.length > 2000) {
    return {
      success: false,
      message: "Verification notes must not exceed 2,000 characters.",
    };
  }

  try {
    // 9. Check the credential and record the decision atomically.
    const result = await prisma.$transaction(async (tx) => {
      const credential = await tx.professionalCredential.findUnique({
        where: { id: credentialId },
        select: {
          id: true,
          professionalId: true,
          verificationStatus: true,
          documents: {
            select: {
              uploadedById: true,
            },
          },
        },
      });

      if (!credential) {
        return { kind: "not-found" as const };
      }

      // 10. Prevent anyone who uploaded a supporting document
      // from independently verifying this credential.
      const uploadedByCurrentAdmin = credential.documents.some(
        (document) => document.uploadedById === session.user.id,
      );

      if (uploadedByCurrentAdmin) {
        return { kind: "self-upload" as const };
      }

      // 11. Update the current credential status.
      await tx.professionalCredential.update({
        where: { id: credential.id },
        data: {
          verificationStatus: status,
        },
      });

      // 12. Preserve the verification decision in history.
      await tx.credentialVerification.create({
        data: {
          credentialId: credential.id,
          reviewedById: session.user.id,
          status,
          verificationMethod,
          verificationReference: verificationReference || null,
          notes: notes || null,
        },
      });

      // 13. Record the action in the audit log.
      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: "CREDENTIAL_VERIFICATION_RECORDED",
          entityType: "ProfessionalCredential",
          entityId: credential.id,
          previousValues: {
            verificationStatus: credential.verificationStatus,
          },
          newValues: {
            verificationStatus: status,
            verificationMethod,
            verificationReference: verificationReference || null,
            notes: notes || null,
          },
        },
      });

      return {
        kind: "success" as const,
        professionalId: credential.professionalId,
      };
    });

    // 14. Handle the transaction result.
    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The credential was not found.",
      };
    }

    if (result.kind === "self-upload") {
      return {
        success: false,
        message:
          "You cannot verify a credential for which you uploaded supporting documents.",
      };
    }

    // 15. Refresh the professional's details page.
    revalidatePath(`/admin/healthcare-professionals/${result.professionalId}`);

    return {
      success: true,
      message: "Credential verification decision recorded successfully.",
    };
  } catch (error) {
    console.error("Failed to verify credential:", error);

    return {
      success: false,
      message: "Unable to record the verification decision. Please try again.",
    };
  }
}

type ReviewProfessionalProfileInput = {
  professionalId: string;
  status: "APPROVED" | "REJECTED";
  reason?: string;
};

type ReviewProfessionalProfileResult = {
  success: boolean;
  message: string;
};

export async function reviewProfessionalProfile(
  input: ReviewProfessionalProfileInput,
): Promise<ReviewProfessionalProfileResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to review professional profiles.",
    };
  }

  // 2. Check profile update permission.
  const role = session.user.role as
    | "superadmin"
    | "admin"
    | "appointmentManager"
    | "contentManager";

  const canReview = await hasAdminPermissionForRole(role, {
    professionals: ["update"],
  });

  if (!canReview) {
    return {
      success: false,
      message: "You are not authorised to review professional profiles.",
    };
  }

  // 3. Clean the submitted information.
  const professionalId =
    typeof input?.professionalId === "string"
      ? input.professionalId.trim()
      : "";

  const status = input?.status;
  const reason = typeof input?.reason === "string" ? input.reason.trim() : "";

  // 4. Validate the professional ID.
  if (!professionalId) {
    return {
      success: false,
      message: "A valid professional ID is required.",
    };
  }

  // 5. Validate the review decision.
  if (status !== "APPROVED" && status !== "REJECTED") {
    return {
      success: false,
      message: "Please select a valid profile review decision.",
    };
  }

  // 6. Require a reason when rejecting a profile.
  if (status === "REJECTED" && !reason) {
    return {
      success: false,
      message: "Please provide a reason for rejecting this profile.",
    };
  }

  if (reason.length > 2000) {
    return {
      success: false,
      message: "The review reason must not exceed 2,000 characters.",
    };
  }

  try {
    // 7. Find the professional and record the review.
    const result = await prisma.$transaction(async (tx) => {
      const professional = await tx.healthcareProfessional.findUnique({
        where: { id: professionalId },
        select: {
          id: true,
          profileStatus: true,
        },
      });

      if (!professional) {
        return { kind: "not-found" as const };
      }

      // 8. Avoid creating duplicate audit entries.
      if (professional.profileStatus === status) {
        return { kind: "unchanged" as const };
      }

      // 9. Update the profile review status.
      await tx.healthcareProfessional.update({
        where: { id: professional.id },
        data: {
          profileStatus: status,
        },
      });

      // 10. Record the decision in the audit log.
      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: "PROFESSIONAL_PROFILE_REVIEWED",
          entityType: "HealthcareProfessional",
          entityId: professional.id,
          previousValues: {
            profileStatus: professional.profileStatus,
          },
          newValues: {
            profileStatus: status,
            reason: reason || null,
          },
        },
      });

      return { kind: "success" as const };
    });

    // 11. Handle the transaction result.
    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The healthcare professional was not found.",
      };
    }

    if (result.kind === "unchanged") {
      return {
        success: true,
        message: `This profile is already ${status.toLowerCase()}.`,
      };
    }

    // 12. Refresh the professional list and details page.
    revalidatePath("/admin/healthcare-professionals");
    revalidatePath(`/admin/healthcare-professionals/${professionalId}`);

    return {
      success: true,
      message:
        status === "APPROVED"
          ? "Professional profile approved successfully."
          : "Professional profile rejected successfully.",
    };
  } catch (error) {
    console.error("Failed to review professional profile:", error);

    return {
      success: false,
      message: "Unable to review the profile. Please try again.",
    };
  }
}

type UpdateProfessionalOperationalStatusInput = {
  professionalId: string;
  status: "ACTIVE" | "INACTIVE";
  reason?: string;
};

type UpdateProfessionalOperationalStatusResult = {
  success: boolean;
  message: string;
};

export async function updateProfessionalOperationalStatus(
  input: UpdateProfessionalOperationalStatusInput,
): Promise<UpdateProfessionalOperationalStatusResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to update professional status.",
    };
  }

  // 2. Check permission.
  const role = session.user.role as
    | "superadmin"
    | "admin"
    | "appointmentManager"
    | "contentManager";

  const canUpdate = await hasAdminPermissionForRole(role, {
    professionals: ["update"],
  });

  if (!canUpdate) {
    return {
      success: false,
      message: "You are not authorised to update professional status.",
    };
  }

  // 3. Clean and validate the submitted information.
  const professionalId =
    typeof input?.professionalId === "string"
      ? input.professionalId.trim()
      : "";

  const status = input?.status;
  const reason = typeof input?.reason === "string" ? input.reason.trim() : "";

  if (!professionalId) {
    return {
      success: false,
      message: "A valid professional ID is required.",
    };
  }

  if (status !== "ACTIVE" && status !== "INACTIVE") {
    return {
      success: false,
      message: "Please select a valid operational status.",
    };
  }

  if (status === "INACTIVE" && !reason) {
    return {
      success: false,
      message: "Please provide a reason for deactivation.",
    };
  }

  if (reason.length > 2000) {
    return {
      success: false,
      message: "The reason must not exceed 2,000 characters.",
    };
  }

  try {
    // 4. Update the status and record the action atomically.
    const result = await prisma.$transaction(async (tx) => {
      const professional = await tx.healthcareProfessional.findUnique({
        where: { id: professionalId },
        select: {
          id: true,
          profileStatus: true,
          operationalStatus: true,
        },
      });

      if (!professional) {
        return { kind: "not-found" as const };
      }

      // 5. Only approved professionals can be activated.
      if (status === "ACTIVE" && professional.profileStatus !== "APPROVED") {
        return { kind: "not-approved" as const };
      }

      // 6. Avoid duplicate updates.
      if (professional.operationalStatus === status) {
        return { kind: "unchanged" as const };
      }

      // 7. Update operational status.
      await tx.healthcareProfessional.update({
        where: { id: professional.id },
        data: {
          operationalStatus: status,
        },
      });

      // 8. Record the change in the audit log.
      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: "PROFESSIONAL_OPERATIONAL_STATUS_UPDATED",
          entityType: "HealthcareProfessional",
          entityId: professional.id,
          previousValues: {
            operationalStatus: professional.operationalStatus,
          },
          newValues: {
            operationalStatus: status,
            reason: reason || null,
          },
        },
      });

      return { kind: "success" as const };
    });

    // 9. Handle transaction results.
    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The healthcare professional was not found.",
      };
    }

    if (result.kind === "not-approved") {
      return {
        success: false,
        message:
          "This professional's profile must be approved before activation.",
      };
    }

    if (result.kind === "unchanged") {
      return {
        success: true,
        message: `This professional is already ${status.toLowerCase()}.`,
      };
    }

    // 10. Refresh the listing and details page.
    revalidatePath("/admin/healthcare-professionals");
    revalidatePath(`/admin/healthcare-professionals/${professionalId}`);

    return {
      success: true,
      message:
        status === "ACTIVE"
          ? "Healthcare professional activated successfully."
          : "Healthcare professional deactivated successfully.",
    };
  } catch (error) {
    console.error("Failed to update professional operational status:", error);

    return {
      success: false,
      message: "Unable to update professional status. Please try again.",
    };
  }
}

type ProfessionalServiceAssignmentResult = {
  success: boolean;
  message: string;
  assignmentId?: string;
};

const validProfessionalServiceModes = [
  "IN_PERSON",
  "HOME_VISIT",
  "VIRTUAL",
] as const;

type ProfessionalServiceMode = (typeof validProfessionalServiceModes)[number];

function parseProfessionalServiceModes(
  value: unknown,
): ProfessionalServiceMode[] | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  if (
    value.some(
      (mode) =>
        typeof mode !== "string" ||
        !validProfessionalServiceModes.includes(
          mode as ProfessionalServiceMode,
        ),
    )
  ) {
    return null;
  }

  const modes = value as ProfessionalServiceMode[];

  if (new Set(modes).size !== modes.length) {
    return null;
  }

  return modes;
}

function isUniqueConstraintError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

// ============================================================
// CREATE PROFESSIONAL-SERVICE ASSIGNMENT
// ============================================================

export async function createProfessionalServiceAssignment(input: {
  professionalId: string;
  serviceId: string;
  modes: string[];
}): Promise<ProfessionalServiceAssignmentResult> {
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to manage service assignments.",
    };
  }

  const role = session.user.role as
    | "superadmin"
    | "admin"
    | "appointmentManager"
    | "contentManager";

  const canManage = await hasAdminPermissionForRole(role, {
    professionals: ["manageServices"],
  });

  if (!canManage) {
    return {
      success: false,
      message: "You are not authorised to manage service assignments.",
    };
  }

  const professionalId =
    typeof input?.professionalId === "string"
      ? input.professionalId.trim()
      : "";

  const serviceId =
    typeof input?.serviceId === "string" ? input.serviceId.trim() : "";

  const modes = parseProfessionalServiceModes(input?.modes);

  if (!professionalId || !serviceId) {
    return {
      success: false,
      message: "A valid professional and healthcare service are required.",
    };
  }

  if (!modes) {
    return {
      success: false,
      message: "Please select at least one valid appointment mode.",
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const professional = await tx.healthcareProfessional.findUnique({
        where: { id: professionalId },
        select: {
          id: true,
          profileStatus: true,
          operationalStatus: true,
          credentials: {
            select: {
              credentialName: true,
              credentialType: true,
              issuingBody: true,
              issueDate: true,
              expiryDate: true,
              verificationStatus: true,
            },
          },
        },
      });

      if (!professional) {
        return { kind: "professional-not-found" as const };
      }

      if (professional.profileStatus !== "APPROVED") {
        return { kind: "professional-not-approved" as const };
      }

      if (professional.operationalStatus !== "ACTIVE") {
        return { kind: "professional-inactive" as const };
      }

      const service = await tx.healthcareService.findUnique({
        where: { id: serviceId },
        select: {
          id: true,
          name: true,
          eligibilityStatus: true,
          isActive: true,
          acceptsAppointments: true,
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
          credentialRequirementGroups: {
            select: {
              name: true,
              matchMode: true,
              requirements: {
                select: {
                  credentialType: true,
                  credentialName: true,
                  issuingBody: true,
                },
              },
            },
          },
        },
      });

      if (!service) {
        return { kind: "service-not-found" as const };
      }

      if (
        service.eligibilityStatus !== "APPROVED" ||
        !service.isActive ||
        !service.acceptsAppointments ||
        !service.category.isActive
      ) {
        return { kind: "service-unavailable" as const };
      }

      const supportedModes = service.appointmentModes.map((item) => item.mode);

      if (modes.some((mode) => !supportedModes.includes(mode))) {
        return { kind: "invalid-modes" as const };
      }

      const eligibility = evaluateProfessionalEligibility({
        professional: {
          profileStatus: professional.profileStatus,
          operationalStatus: professional.operationalStatus,
          credentials: professional.credentials,
        },
        service: {
          eligibilityStatus: service.eligibilityStatus,
          isActive: service.isActive,
          acceptsAppointments: service.acceptsAppointments,
          category: service.category,
          appointmentModes: service.appointmentModes,
          credentialRequirementGroups: service.credentialRequirementGroups,
        },
        assignment: {
          isActive: true,
          modes: modes.map((mode) => ({ mode })),
        },
      });

      if (!eligibility.isEligible) {
        return {
          kind: "ineligible" as const,
          reasons: eligibility.reasons,
        };
      }

      const existingAssignment = await tx.professionalService.findFirst({
        where: {
          professionalId,
          serviceId,
        },
        select: {
          id: true,
        },
      });

      if (existingAssignment) {
        return { kind: "duplicate" as const };
      }

      const assignment = await tx.professionalService.create({
        data: {
          professionalId,
          serviceId,
          isActive: true,
          modes: {
            create: modes.map((mode) => ({ mode })),
          },
        },
        select: {
          id: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: "PROFESSIONAL_SERVICE_ASSIGNED",
          entityType: "ProfessionalService",
          entityId: assignment.id,
          newValues: {
            professionalId,
            serviceId,
            modes,
            isActive: true,
          },
        },
      });

      return {
        kind: "success" as const,
        assignmentId: assignment.id,
      };
    });

    if (result.kind === "professional-not-found") {
      return {
        success: false,
        message: "The healthcare professional was not found.",
      };
    }

    if (result.kind === "professional-not-approved") {
      return {
        success: false,
        message: "The professional's profile must be approved first.",
      };
    }

    if (result.kind === "professional-inactive") {
      return {
        success: false,
        message:
          "The professional must be active before receiving assignments.",
      };
    }

    if (result.kind === "service-not-found") {
      return {
        success: false,
        message: "The healthcare service was not found.",
      };
    }

    if (result.kind === "service-unavailable") {
      return {
        success: false,
        message:
          "The service must be approved, active, accepting appointments and belong to an active category.",
      };
    }

    if (result.kind === "invalid-modes") {
      return {
        success: false,
        message:
          "One or more selected appointment modes are not supported by this service.",
      };
    }

    if (result.kind === "ineligible") {
      return {
        success: false,
        message: `This professional is not eligible for the selected service: ${result.reasons.join(" ")}`,
      };
    }

    if (result.kind === "duplicate") {
      return {
        success: false,
        message: "This professional is already assigned to this service.",
      };
    }

    revalidatePath("/admin/healthcare-professionals");
    revalidatePath(`/admin/healthcare-professionals/${professionalId}`);

    return {
      success: true,
      message: "Healthcare service assigned successfully.",
      assignmentId: result.assignmentId,
    };
  } catch (error) {
    console.error("Failed to create professional-service assignment:", error);

    if (isUniqueConstraintError(error)) {
      return {
        success: false,
        message: "This service is already assigned to the professional.",
      };
    }

    return {
      success: false,
      message: "Unable to create the service assignment. Please try again.",
    };
  }
}

// ============================================================
// UPDATE PROFESSIONAL-SERVICE APPOINTMENT MODES
// ============================================================

export async function updateProfessionalServiceAssignmentModes(input: {
  assignmentId: string;
  modes: string[];
}): Promise<ProfessionalServiceAssignmentResult> {
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to manage service assignments.",
    };
  }

  const role = session.user.role as
    | "superadmin"
    | "admin"
    | "appointmentManager"
    | "contentManager";

  const canManage = await hasAdminPermissionForRole(role, {
    professionals: ["manageServices"],
  });

  if (!canManage) {
    return {
      success: false,
      message: "You are not authorised to manage service assignments.",
    };
  }

  const assignmentId =
    typeof input?.assignmentId === "string" ? input.assignmentId.trim() : "";

  const modes = parseProfessionalServiceModes(input?.modes);

  if (!assignmentId) {
    return {
      success: false,
      message: "A valid service assignment is required.",
    };
  }

  if (!modes) {
    return {
      success: false,
      message: "Please select at least one valid appointment mode.",
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const assignment = await tx.professionalService.findUnique({
        where: { id: assignmentId },
        include: {
          modes: {
            select: {
              mode: true,
            },
          },
          service: {
            select: {
              appointmentModes: {
                select: {
                  mode: true,
                },
              },
            },
          },
        },
      });

      if (!assignment) {
        return { kind: "not-found" as const };
      }

      const supportedModes = assignment.service.appointmentModes.map(
        (item) => item.mode,
      );

      if (modes.some((mode) => !supportedModes.includes(mode))) {
        return { kind: "invalid-modes" as const };
      }

      const previousModes = assignment.modes.map((item) => item.mode).sort();

      const newModes = [...modes].sort();

      const unchanged =
        previousModes.length === newModes.length &&
        previousModes.every((mode, index) => mode === newModes[index]);

      if (unchanged) {
        return { kind: "unchanged" as const };
      }

      await tx.professionalServiceMode.deleteMany({
        where: {
          professionalServiceId: assignment.id,
        },
      });

      await tx.professionalServiceMode.createMany({
        data: modes.map((mode) => ({
          professionalServiceId: assignment.id,
          mode,
        })),
      });

      await tx.professionalService.update({
        where: { id: assignment.id },
        data: {
          updatedAt: new Date(),
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: "PROFESSIONAL_SERVICE_MODES_UPDATED",
          entityType: "ProfessionalService",
          entityId: assignment.id,
          previousValues: {
            modes: previousModes,
          },
          newValues: {
            modes: newModes,
          },
        },
      });

      return {
        kind: "success" as const,
        professionalId: assignment.professionalId,
      };
    });

    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The service assignment was not found.",
      };
    }

    if (result.kind === "invalid-modes") {
      return {
        success: false,
        message:
          "One or more selected appointment modes are not supported by this service.",
      };
    }

    if (result.kind === "unchanged") {
      return {
        success: true,
        message: "No changes were made to the appointment modes.",
      };
    }

    revalidatePath(`/admin/healthcare-professionals/${result.professionalId}`);

    return {
      success: true,
      message: "Professional appointment modes updated successfully.",
    };
  } catch (error) {
    console.error("Failed to update professional-service modes:", error);

    return {
      success: false,
      message: "Unable to update appointment modes. Please try again.",
    };
  }
}

// ============================================================
// ACTIVATE / DEACTIVATE PROFESSIONAL-SERVICE ASSIGNMENT
// ============================================================


export async function updateProfessionalServiceAssignmentStatus(input: {
  assignmentId: string;
  status: "ACTIVE" | "INACTIVE";
  reason?: string;
}): Promise<ProfessionalServiceAssignmentResult> {
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to manage service assignments.",
    };
  }

  const role = session.user.role as
    | "superadmin"
    | "admin"
    | "appointmentManager"
    | "contentManager";

  const canManage = await hasAdminPermissionForRole(role, {
    professionals: ["manageServices"],
  });

  if (!canManage) {
    return {
      success: false,
      message: "You are not authorised to manage service assignments.",
    };
  }

  const assignmentId =
    typeof input?.assignmentId === "string" ? input.assignmentId.trim() : "";

  const status = input?.status;
  const reason = typeof input?.reason === "string" ? input.reason.trim() : "";

  if (!assignmentId) {
    return {
      success: false,
      message: "A valid service assignment is required.",
    };
  }

  if (status !== "ACTIVE" && status !== "INACTIVE") {
    return {
      success: false,
      message: "Please select a valid assignment status.",
    };
  }

  if (status === "INACTIVE" && !reason) {
    return {
      success: false,
      message: "Please provide a reason for deactivating this assignment.",
    };
  }

  if (reason.length > 2000) {
    return {
      success: false,
      message: "The reason must not exceed 2,000 characters.",
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const assignment = await tx.professionalService.findUnique({
        where: { id: assignmentId },
        include: {
          modes: {
            select: {
              mode: true,
            },
          },
          professional: {
            select: {
              id: true,
              profileStatus: true,
              operationalStatus: true,
              credentials: {
                select: {
                  credentialName: true,
                  credentialType: true,
                  issuingBody: true,
                  issueDate: true,
                  expiryDate: true,
                  verificationStatus: true,
                },
              },
            },
          },
          service: {
            select: {
              eligibilityStatus: true,
              isActive: true,
              acceptsAppointments: true,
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
              credentialRequirementGroups: {
                select: {
                  name: true,
                  matchMode: true,
                  requirements: {
                    select: {
                      credentialType: true,
                      credentialName: true,
                      issuingBody: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!assignment) {
        return { kind: "not-found" as const };
      }

      const isActive = status === "ACTIVE";

      if (assignment.isActive === isActive) {
        return { kind: "unchanged" as const };
      }

      if (isActive) {
        const eligibility = evaluateProfessionalEligibility({
          professional: {
            profileStatus: assignment.professional.profileStatus,
            operationalStatus: assignment.professional.operationalStatus,
            credentials: assignment.professional.credentials,
          },
          service: {
            eligibilityStatus: assignment.service.eligibilityStatus,
            isActive: assignment.service.isActive,
            acceptsAppointments: assignment.service.acceptsAppointments,
            category: assignment.service.category,
            appointmentModes: assignment.service.appointmentModes,
            credentialRequirementGroups:
              assignment.service.credentialRequirementGroups,
          },
          assignment: {
            isActive: true,
            modes: assignment.modes,
          },
        });

        if (!eligibility.isEligible) {
          return {
            kind: "ineligible" as const,
            reasons: eligibility.reasons,
          };
        }
      }

      await tx.professionalService.update({
        where: { id: assignment.id },
        data: {
          isActive,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: isActive
            ? "PROFESSIONAL_SERVICE_ASSIGNMENT_ACTIVATED"
            : "PROFESSIONAL_SERVICE_ASSIGNMENT_DEACTIVATED",
          entityType: "ProfessionalService",
          entityId: assignment.id,
          previousValues: {
            isActive: assignment.isActive,
          },
          newValues: {
            isActive,
            reason: reason || null,
          },
        },
      });
      
      return {
        kind: "success" as const,
        professionalId: assignment.professionalId,
      };
    });
    
    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The service assignment was not found.",
      };
    }
    
    if (result.kind === "ineligible") {
      return {
        success: false,
        message: `This professional is not currently eligible for this service. ${result.reasons.join(" ")}`,
      };
    }
    
    if (result.kind === "unchanged") {
      return {
        success: true,
        message: `This service assignment is already ${status.toLowerCase()}.`,
      };
    }

    revalidatePath(`/admin/healthcare-professionals/${result.professionalId}`);
    
    return {
      success: true,
      message:
        status === "ACTIVE"
          ? "Professional-service assignment activated successfully."
          : "Professional-service assignment deactivated successfully.",
    };
  } catch (error) {
    console.error("Failed to update professional-service assignment:", error);
    
    return {
      success: false,
      message: "Unable to update the service assignment. Please try again.",
    };
  }
}

