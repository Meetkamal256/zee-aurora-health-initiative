"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/db/prisma";
import { getAdminSession, hasAdminPermissionForRole } from "@/lib/auth/session";

type ProfessionalLocationAssignmentResult = {
  success: boolean;
  message: string;
};

type AdminRole =
  | "superadmin"
  | "admin"
  | "appointmentManager"
  | "contentManager";

async function canManageProfessionalLocations(role: AdminRole) {
  return hasAdminPermissionForRole(role, {
    professionals: ["manageLocations"],
  });
}

// ============================================================
// CREATE PROFESSIONAL-LOCATION ASSIGNMENT
// ============================================================

export async function createProfessionalLocationAssignment(input: {
  professionalId: string;
  locationId: string;
}): Promise<ProfessionalLocationAssignmentResult> {
  const session = await getAdminSession();
  
  if (!session) {
    return {
      success: false,
      message: "You must be logged in to manage location assignments.",
    };
  }
  
  const role = session.user.role as AdminRole;
  const canManage = await canManageProfessionalLocations(role);
  
  if (!canManage) {
    return {
      success: false,
      message: "You are not authorised to manage location assignments.",
    };
  }
  
  const professionalId =
    typeof input?.professionalId === "string"
      ? input.professionalId.trim()
      : "";
  
  const locationId =
    typeof input?.locationId === "string" ? input.locationId.trim() : "";
  
  if (!professionalId || !locationId) {
    return {
      success: false,
      message: "A valid professional and healthcare location are required.",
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
      
      const location = await tx.healthcareLocation.findUnique({
        where: { id: locationId },
        select: {
          id: true,
          name: true,
          isActive: true,
        },
      });
      
      if (!location) {
        return { kind: "location-not-found" as const };
      }
      
      if (!location.isActive) {
        return { kind: "location-inactive" as const };
      }
      
      const existingAssignment = await tx.professionalLocation.findFirst({
        where: {
          professionalId,
          locationId,
        },
        select: {
          id: true,
          isActive: true,
        },
      });
      
      if (existingAssignment) {
        return {
          kind: "already-assigned" as const,
          isActive: existingAssignment.isActive,
        };
      }
      
      const assignment = await tx.professionalLocation.create({
        data: {
          professionalId,
          locationId,
          isActive: true,
        },
      });
      
      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: "PROFESSIONAL_LOCATION_ASSIGNED",
          entityType: "ProfessionalLocation",
          entityId: assignment.id,
          previousValues: {},
          newValues: {
            professionalId,
            locationId,
            locationName: location.name,
            isActive: true,
          },
        },
      });
      
      return {
        kind: "success" as const,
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
        message: "Only approved professionals can be assigned to locations.",
      };
    }
    
    if (result.kind === "professional-inactive") {
      return {
        success: false,
        message: "Only active professionals can be assigned to locations.",
      };
    }
    
    if (result.kind === "location-not-found") {
      return {
        success: false,
        message: "The healthcare location was not found.",
      };
    }
    
    if (result.kind === "location-inactive") {
      return {
        success: false,
        message: "Only active healthcare locations can be assigned.",
      };
    }
    
    if (result.kind === "already-assigned") {
      return {
        success: false,
        message: result.isActive
          ? "This professional is already assigned to the location."
          : "An inactive assignment already exists. Reactivate the existing assignment instead.",
      };
    }
    
    revalidatePath("/admin/healthcare-professionals");
    revalidatePath(`/admin/healthcare-professionals/${professionalId}`);
    
    return {
      success: true,
      message: "Professional assigned to the location successfully.",
    };
  } catch (error) {
    console.error("Failed to create professional-location assignment:", error);
    
    return {
      success: false,
      message:
        "Unable to assign the professional to this location. Please try again.",
    };
  }
}

// ============================================================
// UPDATE PROFESSIONAL-LOCATION ASSIGNMENT STATUS
// ============================================================

export async function updateProfessionalLocationAssignmentStatus(input: {
  assignmentId: string;
  status: "ACTIVE" | "INACTIVE";
  reason?: string;
}): Promise<ProfessionalLocationAssignmentResult> {
  const session = await getAdminSession();
  
  if (!session) {
    return {
      success: false,
      message: "You must be logged in to manage location assignments.",
    };
  }
  
  const role = session.user.role as AdminRole;
  const canManage = await canManageProfessionalLocations(role);
  
  if (!canManage) {
    return {
      success: false,
      message: "You are not authorised to manage location assignments.",
    };
  }
  
  const assignmentId =
    typeof input?.assignmentId === "string" ? input.assignmentId.trim() : "";
  
  const status = input?.status;
  const reason = typeof input?.reason === "string" ? input.reason.trim() : "";
  
  if (!assignmentId) {
    return {
      success: false,
      message: "A valid location assignment is required.",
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
      const assignment = await tx.professionalLocation.findUnique({
        where: { id: assignmentId },
        include: {
          professional: {
            select: {
              id: true,
              profileStatus: true,
              operationalStatus: true,
            },
          },
          location: {
            select: {
              id: true,
              name: true,
              isActive: true,
            },
          },
        },
      });
      
      if (!assignment) {
        return { kind: "not-found" as const };
      }
      
      const isActive = status === "ACTIVE";
      
      if (assignment.isActive === isActive) {
        return {
          kind: "unchanged" as const,
          professionalId: assignment.professionalId,
        };
      }
      
      if (isActive) {
        if (assignment.professional.profileStatus !== "APPROVED") {
          return { kind: "professional-not-approved" as const };
        }
        
        if (assignment.professional.operationalStatus !== "ACTIVE") {
          return { kind: "professional-inactive" as const };
        }
        
        if (!assignment.location.isActive) {
          return { kind: "location-inactive" as const };
        }
      }
      
      await tx.professionalLocation.update({
        where: { id: assignment.id },
        data: {
          isActive,
        },
      });
      
      await tx.auditLog.create({
        data: {
          actorUserId: session.user.id,
          action: isActive
            ? "PROFESSIONAL_LOCATION_ASSIGNMENT_ACTIVATED"
            : "PROFESSIONAL_LOCATION_ASSIGNMENT_DEACTIVATED",
          entityType: "ProfessionalLocation",
          entityId: assignment.id,
          previousValues: {
            isActive: assignment.isActive,
          },
          newValues: {
            isActive,
            reason: reason || null,
            professionalId: assignment.professionalId,
            locationId: assignment.locationId,
            locationName: assignment.location.name,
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
        message: "The professional-location assignment was not found.",
      };
    }
    
    if (result.kind === "professional-not-approved") {
      return {
        success: false,
        message:
          "Only approved professionals can have active location assignments.",
      };
    }
    
    if (result.kind === "professional-inactive") {
      return {
        success: false,
        message:
          "The professional must be active before this assignment can be reactivated.",
      };
    }
    
    if (result.kind === "location-inactive") {
      return {
        success: false,
        message:
          "The healthcare location must be active before this assignment can be activated.",
      };
    }
    
    if (result.kind === "unchanged") {
      return {
        success: true,
        message: `This location assignment is already ${status.toLowerCase()}.`,
      };
    }
    
    revalidatePath("/admin/healthcare-professionals");
    revalidatePath(`/admin/healthcare-professionals/${result.professionalId}`);
    
    return {
      success: true,
      message:
        status === "ACTIVE"
          ? "Professional-location assignment activated successfully."
          : "Professional-location assignment deactivated successfully.",
    };
  } catch (error) {
    console.error("Failed to update professional-location assignment:", error);
    
    return {
      success: false,
      message: "Unable to update the location assignment. Please try again.",
    };
  }
}
