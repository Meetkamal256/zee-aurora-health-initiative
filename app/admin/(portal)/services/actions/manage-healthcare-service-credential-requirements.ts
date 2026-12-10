"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

const credentialTypes = [
  "DEGREE",
  "PROFESSIONAL_LICENSE",
  "SPECIALIST_CERTIFICATION",
  "TRAINING_CERTIFICATE",
  "OTHER",
] as const;

const matchModes = ["ALL_OF", "ANY_OF"] as const;

type CredentialType = (typeof credentialTypes)[number];
type MatchMode = (typeof matchModes)[number];

type ActionResult = {
  success: boolean;
  message: string;
};

type RequirementGroupInput = {
  name: string;
  description?: string | null;
  matchMode: string;
};

type CredentialRequirementInput = {
  credentialType: string;
  credentialName?: string | null;
  issuingBody?: string | null;
};

// Authenticate the administrator and check the dedicated permission.
async function getAuthorizedAdmin() {
  const session = await getAdminSession();

  if (!session) {
    return null;
  }

  const canManageRequirements = await hasAdminPermission({
    services: ["manageRequirements"],
  });

  if (!canManageRequirements) {
    return null;
  }

  return {
    userId: session.user.id,
  };
}

function isMatchMode(value: string): value is MatchMode {
  return matchModes.includes(value as MatchMode);
}

function isCredentialType(value: string): value is CredentialType {
  return credentialTypes.includes(value as CredentialType);
}

function refreshServicePages(serviceId: string) {
  revalidatePath("/admin/services");
  revalidatePath(`/admin/services/${serviceId}/edit`);
}

// --------------------------------------------------
// 1. Create a credential requirement group
// --------------------------------------------------

export async function createHealthcareServiceCredentialRequirementGroup(
  serviceId: string,
  input: RequirementGroupInput,
): Promise<ActionResult> {
  const admin = await getAuthorizedAdmin();

  if (!admin) {
    return {
      success: false,
      message: "You are not authorised to manage credential requirements.",
    };
  }

  const validServiceId = typeof serviceId === "string" ? serviceId.trim() : "";

  const name = typeof input?.name === "string" ? input.name.trim() : "";

  const description =
    typeof input?.description === "string"
      ? input.description.trim()
      : input?.description === null || input?.description === undefined
        ? ""
        : null;

  if (!validServiceId) {
    return {
      success: false,
      message: "Invalid healthcare service provided.",
    };
  }

  if (!name || name.length > 120) {
    return {
      success: false,
      message: "Group name is required and must not exceed 120 characters.",
    };
  }

  if (description === null || (description && description.length > 1000)) {
    return {
      success: false,
      message: "Group description must not exceed 1,000 characters.",
    };
  }

  const matchMode =
    typeof input?.matchMode === "string" && isMatchMode(input.matchMode)
      ? input.matchMode
      : null;

  if (!matchMode) {
    return {
      success: false,
      message: "Please select a valid credential matching mode.",
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const service = await tx.healthcareService.findUnique({
        where: {
          id: validServiceId,
        },
        select: {
          id: true,
        },
      });

      if (!service) {
        return {
          success: false,
          message: "The selected healthcare service could not be found.",
        };
      }

      const duplicate = await tx.serviceCredentialRequirementGroup.findFirst({
        where: {
          serviceId: service.id,
          name: {
            equals: name,
            mode: "insensitive",
          },
        },
        select: {
          id: true,
        },
      });

      if (duplicate) {
        return {
          success: false,
          message: "A requirement group with this name already exists.",
        };
      }

      const group = await tx.serviceCredentialRequirementGroup.create({
        data: {
          serviceId: service.id,
          name,
          description: description || null,
          matchMode,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: admin.userId,
          action: "SERVICE_CREDENTIAL_REQUIREMENT_GROUP_CREATED",
          entityType: "ServiceCredentialRequirementGroup",
          entityId: group.id,
          newValues: {
            serviceId: service.id,
            name: group.name,
            description: group.description,
            matchMode: group.matchMode,
          },
        },
      });

      return {
        success: true,
        message: "Credential requirement group created successfully.",
      };
    });

    if (result.success) {
      refreshServicePages(validServiceId);
    }

    return result;
  } catch (error) {
    console.error("Failed to create credential requirement group:", error);

    return {
      success: false,
      message: "Unable to create the requirement group. Please try again.",
    };
  }
}

// --------------------------------------------------
// 2. Update a credential requirement group
// --------------------------------------------------

export async function updateHealthcareServiceCredentialRequirementGroup(
  serviceId: string,
  groupId: string,
  input: RequirementGroupInput,
): Promise<ActionResult> {
  const admin = await getAuthorizedAdmin();

  if (!admin) {
    return {
      success: false,
      message: "You are not authorised to manage credential requirements.",
    };
  }

  const validServiceId = typeof serviceId === "string" ? serviceId.trim() : "";

  const validGroupId = typeof groupId === "string" ? groupId.trim() : "";

  const name = typeof input?.name === "string" ? input.name.trim() : "";

  const description =
    typeof input?.description === "string"
      ? input.description.trim()
      : input?.description === null || input?.description === undefined
        ? ""
        : null;

  if (!validServiceId || !validGroupId) {
    return {
      success: false,
      message: "Invalid healthcare service or requirement group.",
    };
  }

  if (!name || name.length > 120) {
    return {
      success: false,
      message: "Group name is required and must not exceed 120 characters.",
    };
  }

  if (description === null || (description && description.length > 1000)) {
    return {
      success: false,
      message: "Group description must not exceed 1,000 characters.",
    };
  }

  const matchMode =
    typeof input?.matchMode === "string" && isMatchMode(input.matchMode)
      ? input.matchMode
      : null;

  if (!matchMode) {
    return {
      success: false,
      message: "Please select a valid credential matching mode.",
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const group = await tx.serviceCredentialRequirementGroup.findFirst({
        where: {
          id: validGroupId,
          serviceId: validServiceId,
        },
      });

      if (!group) {
        return {
          success: false,
          message: "The selected requirement group could not be found.",
        };
      }

      const duplicate = await tx.serviceCredentialRequirementGroup.findFirst({
        where: {
          serviceId: validServiceId,
          id: {
            not: group.id,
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

      if (duplicate) {
        return {
          success: false,
          message: "A requirement group with this name already exists.",
        };
      }

      const previousValues = {
        name: group.name,
        description: group.description,
        matchMode: group.matchMode,
      };

      if (
        group.name === name &&
        group.description === (description || null) &&
        group.matchMode === matchMode
      ) {
        return {
          success: true,
          message: "No changes were made to the requirement group.",
        };
      }

      await tx.serviceCredentialRequirementGroup.update({
        where: {
          id: group.id,
        },
        data: {
          name,
          description: description || null,
          matchMode,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: admin.userId,
          action: "SERVICE_CREDENTIAL_REQUIREMENT_GROUP_UPDATED",
          entityType: "ServiceCredentialRequirementGroup",
          entityId: group.id,
          previousValues,
          newValues: {
            name,
            description: description || null,
            matchMode,
          },
        },
      });

      return {
        success: true,
        message: "Credential requirement group updated successfully.",
      };
    });

    if (result.success) {
      refreshServicePages(validServiceId);
    }

    return result;
  } catch (error) {
    console.error("Failed to update credential requirement group:", error);

    return {
      success: false,
      message: "Unable to update the requirement group. Please try again.",
    };
  }
}

// --------------------------------------------------
// 3. Delete a credential requirement group
// --------------------------------------------------

export async function deleteHealthcareServiceCredentialRequirementGroup(
  serviceId: string,
  groupId: string,
): Promise<ActionResult> {
  const admin = await getAuthorizedAdmin();

  if (!admin) {
    return {
      success: false,
      message: "You are not authorised to manage credential requirements.",
    };
  }

  const validServiceId = typeof serviceId === "string" ? serviceId.trim() : "";

  const validGroupId = typeof groupId === "string" ? groupId.trim() : "";

  if (!validServiceId || !validGroupId) {
    return {
      success: false,
      message: "Invalid healthcare service or requirement group.",
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const group = await tx.serviceCredentialRequirementGroup.findFirst({
        where: {
          id: validGroupId,
          serviceId: validServiceId,
        },
        include: {
          requirements: true,
        },
      });

      if (!group) {
        return {
          success: false,
          message: "The selected requirement group could not be found.",
        };
      }

      await tx.auditLog.create({
        data: {
          actorUserId: admin.userId,
          action: "SERVICE_CREDENTIAL_REQUIREMENT_GROUP_DELETED",
          entityType: "ServiceCredentialRequirementGroup",
          entityId: group.id,
          previousValues: {
            serviceId: group.serviceId,
            name: group.name,
            description: group.description,
            matchMode: group.matchMode,
            requirements: group.requirements.map((requirement) => ({
              id: requirement.id,
              credentialType: requirement.credentialType,
              credentialName: requirement.credentialName,
              issuingBody: requirement.issuingBody,
            })),
          },
        },
      });

      await tx.serviceCredentialRequirementGroup.delete({
        where: {
          id: group.id,
        },
      });

      return {
        success: true,
        message: "Credential requirement group deleted successfully.",
      };
    });

    if (result.success) {
      refreshServicePages(validServiceId);
    }

    return result;
  } catch (error) {
    console.error("Failed to delete credential requirement group:", error);

    return {
      success: false,
      message: "Unable to delete the requirement group. Please try again.",
    };
  }
}

// --------------------------------------------------
// 4. Add an individual credential requirement
// --------------------------------------------------

export async function createHealthcareServiceCredentialRequirement(
  serviceId: string,
  groupId: string,
  input: CredentialRequirementInput,
): Promise<ActionResult> {
  const admin = await getAuthorizedAdmin();

  if (!admin) {
    return {
      success: false,
      message: "You are not authorised to manage credential requirements.",
    };
  }

  const validServiceId = typeof serviceId === "string" ? serviceId.trim() : "";

  const validGroupId = typeof groupId === "string" ? groupId.trim() : "";

  const credentialType =
    typeof input?.credentialType === "string" ? input.credentialType : "";

  const credentialName =
    typeof input?.credentialName === "string"
      ? input.credentialName.trim()
      : input?.credentialName === null || input?.credentialName === undefined
        ? ""
        : null;

  const issuingBody =
    typeof input?.issuingBody === "string"
      ? input.issuingBody.trim()
      : input?.issuingBody === null || input?.issuingBody === undefined
        ? ""
        : null;

  if (!validServiceId || !validGroupId) {
    return {
      success: false,
      message: "Invalid healthcare service or requirement group.",
    };
  }

  if (!isCredentialType(credentialType)) {
    return {
      success: false,
      message: "Please select a valid credential type.",
    };
  }

  if (
    credentialName === null ||
    (credentialName && credentialName.length > 200)
  ) {
    return {
      success: false,
      message: "Credential name must not exceed 200 characters.",
    };
  }

  if (issuingBody === null || (issuingBody && issuingBody.length > 200)) {
    return {
      success: false,
      message: "Issuing body must not exceed 200 characters.",
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const group = await tx.serviceCredentialRequirementGroup.findFirst({
        where: {
          id: validGroupId,
          serviceId: validServiceId,
        },
        select: {
          id: true,
        },
      });

      if (!group) {
        return {
          success: false,
          message: "The selected requirement group could not be found.",
        };
      }

      const duplicate = await tx.serviceCredentialRequirement.findFirst({
        where: {
          groupId: group.id,
          credentialType,
          credentialName: credentialName || null,
          issuingBody: issuingBody || null,
        },
        select: {
          id: true,
        },
      });

      if (duplicate) {
        return {
          success: false,
          message: "This credential requirement already exists in the group.",
        };
      }

      const requirement = await tx.serviceCredentialRequirement.create({
        data: {
          groupId: group.id,
          credentialType,
          credentialName: credentialName || null,
          issuingBody: issuingBody || null,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: admin.userId,
          action: "SERVICE_CREDENTIAL_REQUIREMENT_CREATED",
          entityType: "ServiceCredentialRequirement",
          entityId: requirement.id,
          newValues: {
            serviceId: validServiceId,
            groupId: group.id,
            credentialType: requirement.credentialType,
            credentialName: requirement.credentialName,
            issuingBody: requirement.issuingBody,
          },
        },
      });

      return {
        success: true,
        message: "Credential requirement added successfully.",
      };
    });

    if (result.success) {
      refreshServicePages(validServiceId);
    }

    return result;
  } catch (error) {
    console.error("Failed to create credential requirement:", error);

    return {
      success: false,
      message: "Unable to add the credential requirement. Please try again.",
    };
  }
}

// --------------------------------------------------
// 5. Update an individual credential requirement
// --------------------------------------------------

export async function updateHealthcareServiceCredentialRequirement(
  serviceId: string,
  groupId: string,
  requirementId: string,
  input: CredentialRequirementInput,
): Promise<ActionResult> {
  const admin = await getAuthorizedAdmin();

  if (!admin) {
    return {
      success: false,
      message: "You are not authorised to manage credential requirements.",
    };
  }

  const validServiceId = typeof serviceId === "string" ? serviceId.trim() : "";

  const validGroupId = typeof groupId === "string" ? groupId.trim() : "";

  const validRequirementId =
    typeof requirementId === "string" ? requirementId.trim() : "";

  const credentialType =
    typeof input?.credentialType === "string" ? input.credentialType : "";

  const credentialName =
    typeof input?.credentialName === "string"
      ? input.credentialName.trim()
      : input?.credentialName === null || input?.credentialName === undefined
        ? ""
        : null;

  const issuingBody =
    typeof input?.issuingBody === "string"
      ? input.issuingBody.trim()
      : input?.issuingBody === null || input?.issuingBody === undefined
        ? ""
        : null;

  if (!validServiceId || !validGroupId || !validRequirementId) {
    return {
      success: false,
      message: "Invalid healthcare service or credential requirement.",
    };
  }

  if (!isCredentialType(credentialType)) {
    return {
      success: false,
      message: "Please select a valid credential type.",
    };
  }

  if (
    credentialName === null ||
    (credentialName && credentialName.length > 200)
  ) {
    return {
      success: false,
      message: "Credential name must not exceed 200 characters.",
    };
  }

  if (issuingBody === null || (issuingBody && issuingBody.length > 200)) {
    return {
      success: false,
      message: "Issuing body must not exceed 200 characters.",
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const requirement = await tx.serviceCredentialRequirement.findFirst({
        where: {
          id: validRequirementId,
          groupId: validGroupId,
          group: {
            serviceId: validServiceId,
          },
        },
      });

      if (!requirement) {
        return {
          success: false,
          message: "The selected credential requirement could not be found.",
        };
      }

      const duplicate = await tx.serviceCredentialRequirement.findFirst({
        where: {
          id: {
            not: requirement.id,
          },
          groupId: validGroupId,
          credentialType,
          credentialName: credentialName || null,
          issuingBody: issuingBody || null,
        },
        select: {
          id: true,
        },
      });

      if (duplicate) {
        return {
          success: false,
          message: "This credential requirement already exists in the group.",
        };
      }

      const previousValues = {
        credentialType: requirement.credentialType,
        credentialName: requirement.credentialName,
        issuingBody: requirement.issuingBody,
      };

      if (
        requirement.credentialType === credentialType &&
        requirement.credentialName === (credentialName || null) &&
        requirement.issuingBody === (issuingBody || null)
      ) {
        return {
          success: true,
          message: "No changes were made to the credential requirement.",
        };
      }

      await tx.serviceCredentialRequirement.update({
        where: {
          id: requirement.id,
        },
        data: {
          credentialType,
          credentialName: credentialName || null,
          issuingBody: issuingBody || null,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: admin.userId,
          action: "SERVICE_CREDENTIAL_REQUIREMENT_UPDATED",
          entityType: "ServiceCredentialRequirement",
          entityId: requirement.id,
          previousValues,
          newValues: {
            credentialType,
            credentialName: credentialName || null,
            issuingBody: issuingBody || null,
          },
        },
      });

      return {
        success: true,
        message: "Credential requirement updated successfully.",
      };
    });

    if (result.success) {
      refreshServicePages(validServiceId);
    }

    return result;
  } catch (error) {
    console.error("Failed to update credential requirement:", error);

    return {
      success: false,
      message: "Unable to update the credential requirement. Please try again.",
    };
  }
}

// --------------------------------------------------
// 6. Delete an individual credential requirement
// --------------------------------------------------

export async function deleteHealthcareServiceCredentialRequirement(
  serviceId: string,
  groupId: string,
  requirementId: string,
): Promise<ActionResult> {
  const admin = await getAuthorizedAdmin();

  if (!admin) {
    return {
      success: false,
      message: "You are not authorised to manage credential requirements.",
    };
  }

  const validServiceId = typeof serviceId === "string" ? serviceId.trim() : "";

  const validGroupId = typeof groupId === "string" ? groupId.trim() : "";

  const validRequirementId =
    typeof requirementId === "string" ? requirementId.trim() : "";

  if (!validServiceId || !validGroupId || !validRequirementId) {
    return {
      success: false,
      message: "Invalid healthcare service or credential requirement.",
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const requirement = await tx.serviceCredentialRequirement.findFirst({
        where: {
          id: validRequirementId,
          groupId: validGroupId,
          group: {
            serviceId: validServiceId,
          },
        },
      });

      if (!requirement) {
        return {
          success: false,
          message: "The selected credential requirement could not be found.",
        };
      }

      await tx.auditLog.create({
        data: {
          actorUserId: admin.userId,
          action: "SERVICE_CREDENTIAL_REQUIREMENT_DELETED",
          entityType: "ServiceCredentialRequirement",
          entityId: requirement.id,
          previousValues: {
            groupId: requirement.groupId,
            credentialType: requirement.credentialType,
            credentialName: requirement.credentialName,
            issuingBody: requirement.issuingBody,
          },
        },
      });

      await tx.serviceCredentialRequirement.delete({
        where: {
          id: requirement.id,
        },
      });

      return {
        success: true,
        message: "Credential requirement deleted successfully.",
      };
    });

    if (result.success) {
      refreshServicePages(validServiceId);
    }

    return result;
  } catch (error) {
    console.error("Failed to delete credential requirement:", error);

    return {
      success: false,
      message: "Unable to delete the credential requirement. Please try again.",
    };
  }
}
