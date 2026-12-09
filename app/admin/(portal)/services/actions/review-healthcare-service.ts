"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type ServiceReviewDecision = "APPROVE" | "REJECT";

type ReviewHealthcareServiceResult = {
  success: boolean;
  message: string;
};

export async function reviewHealthcareService(
  serviceId: string,
  decision: ServiceReviewDecision,
  rejectionReason?: string,
): Promise<ReviewHealthcareServiceResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();
  
  if (!session) {
    return {
      success: false,
      message: "You must be logged in to review a healthcare service.",
    };
  }
  
  // 2. Check review permission.
  const canReview = await hasAdminPermission({
    services: ["review"],
  });
  
  if (!canReview) {
    return {
      success: false,
      message: "You are not authorised to review healthcare services.",
    };
  }
  
  // 3. Clean and validate the submitted information.
  const validServiceId = typeof serviceId === "string" ? serviceId.trim() : "";
  
  if (!validServiceId) {
    return {
      success: false,
      message: "Invalid healthcare service provided.",
    };
  }
  
  if (decision !== "APPROVE" && decision !== "REJECT") {
    return {
      success: false,
      message: "Invalid review decision provided.",
    };
  }
  
  const reason =
    typeof rejectionReason === "string" ? rejectionReason.trim() : "";
  
  if (decision === "REJECT" && !reason) {
    return {
      success: false,
      message: "Please provide a reason for rejecting this service.",
    };
  }

  if (reason.length > 2000) {
    return {
      success: false,
      message: "The rejection reason must not exceed 2,000 characters.",
    };
  }

  if (decision === "APPROVE" && reason) {
    return {
      success: false,
      message:
        "A rejection reason cannot be provided when approving a service.",
    };
  }

  try {
    // 4. Update the service and record the decision atomically.
    const result = await prisma.$transaction(async (tx) => {
      const service = await tx.healthcareService.findUnique({
        where: { id: validServiceId },
        select: {
          id: true,
          name: true,
          eligibilityStatus: true,
          eligibilityApprovedById: true,
          eligibilityApprovedAt: true,
          eligibilityRejectedById: true,
          eligibilityRejectedAt: true,
          eligibilityRejectionReason: true,
          isActive: true,
          acceptsAppointments: true,
        },
      });

      if (!service) {
        return {
          success: false,
          message: "The selected healthcare service could not be found.",
        };
      }

      const approved = decision === "APPROVE";
      const newStatus = approved ? "APPROVED" : "REJECTED";

      // 5. Avoid duplicate audit entries.
      if (service.eligibilityStatus === newStatus) {
        return {
          success: true,
          message: `This service is already ${newStatus.toLowerCase()}.`,
        };
      }

      const reviewedAt = new Date();

      // 6. Update only if the service still has its previous status.
      const updateResult = await tx.healthcareService.updateMany({
        where: {
          id: validServiceId,
          eligibilityStatus: service.eligibilityStatus,
        },
        data: {
          eligibilityStatus: newStatus,

          eligibilityApprovedById: approved ? session.user.id : null,
          eligibilityApprovedAt: approved ? reviewedAt : null,

          eligibilityRejectedById: approved ? null : session.user.id,
          eligibilityRejectedAt: approved ? null : reviewedAt,
          eligibilityRejectionReason: approved ? null : reason,
        },
      });

      if (updateResult.count === 0) {
        return {
          success: false,
          message:
            "This service's review status has changed. Please refresh and try again.",
        };
      }

      // 7. Record the decision in the audit log.
      await tx.auditLog.create({
        data: {
          actorUser: {
            connect: {
              id: session.user.id,
            },
          },
          action: approved
            ? "HEALTHCARE_SERVICE_APPROVED"
            : "HEALTHCARE_SERVICE_REJECTED",
          entityType: "HealthcareService",
          entityId: service.id,

          previousValues: {
            eligibilityStatus: service.eligibilityStatus,
            eligibilityApprovedById: service.eligibilityApprovedById,
            eligibilityApprovedAt:
              service.eligibilityApprovedAt?.toISOString() ?? null,
            eligibilityRejectedById: service.eligibilityRejectedById,
            eligibilityRejectedAt:
              service.eligibilityRejectedAt?.toISOString() ?? null,
            eligibilityRejectionReason: service.eligibilityRejectionReason,
            isActive: service.isActive,
            acceptsAppointments: service.acceptsAppointments,
          },

          newValues: {
            eligibilityStatus: newStatus,
            eligibilityApprovedById: approved ? session.user.id : null,
            eligibilityApprovedAt: approved ? reviewedAt.toISOString() : null,
            eligibilityRejectedById: approved ? null : session.user.id,
            eligibilityRejectedAt: approved ? null : reviewedAt.toISOString(),
            eligibilityRejectionReason: approved ? null : reason,
            isActive: service.isActive,
            acceptsAppointments: service.acceptsAppointments,
          },
        },
      });

      return {
        success: true,
        message: approved
          ? "Healthcare service approved successfully."
          : "Healthcare service rejected successfully.",
      };
    });

    // 8. Refresh the Healthcare Services page.
    if (result.success) {
      revalidatePath("/admin/services");
    }

    return result;
  } catch (error) {
    console.error("Failed to review healthcare service:", error);

    return {
      success: false,
      message: "Unable to review the healthcare service. Please try again.",
    };
  }
}
