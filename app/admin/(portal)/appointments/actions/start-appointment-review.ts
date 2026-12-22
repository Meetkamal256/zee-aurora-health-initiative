"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type StartAppointmentReviewResult = {
  success: boolean;
  message: string;
  appointmentId?: string;
};

function cleanString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function startAppointmentReview(
  appointmentIdInput: string,
): Promise<StartAppointmentReviewResult> {
  // 1. Check authentication.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to review appointments.",
    };
  }

  // 2. Check appointment update permission.
  const canUpdate = await hasAdminPermission({
    appointments: ["update"],
  });

  if (!canUpdate) {
    return {
      success: false,
      message: "You are not authorised to review appointments.",
    };
  }

  // 3. Validate the appointment ID.
  const appointmentId = cleanString(appointmentIdInput);

  if (!appointmentId) {
    return {
      success: false,
      message: "Invalid appointment.",
    };
  }

  try {
    // 4. Change the status and record the activity atomically.
    const result = await prisma.$transaction(
      async (tx) => {
        const existingAppointment = await tx.appointment.findUnique({
          where: {
            id: appointmentId,
          },
          select: {
            id: true,
            reference: true,
            status: true,
          },
        });

        if (!existingAppointment) {
          return {
            kind: "not-found" as const,
          };
        }

        if (existingAppointment.status !== "REQUESTED") {
          return {
            kind: "not-requested" as const,
          };
        }

        // Use a conditional update to prevent duplicate or concurrent
        // review transitions.
        const updated = await tx.appointment.updateMany({
          where: {
            id: appointmentId,
            status: "REQUESTED",
          },
          data: {
            status: "UNDER_REVIEW",
          },
        });

        if (updated.count !== 1) {
          return {
            kind: "already-updated" as const,
          };
        }

        // Record the status transition.
        await tx.appointmentStatusHistory.create({
          data: {
            appointmentId,
            previousStatus: "REQUESTED",
            newStatus: "UNDER_REVIEW",
            changedById: session.user.id,
            actorType: "USER",
            reason: "Appointment review started by an administrator.",
          },
        });

        // Record the action in the audit log.
        await tx.auditLog.create({
          data: {
            actorUserId: session.user.id,
            action: "APPOINTMENT_REVIEW_STARTED",
            entityType: "Appointment",
            entityId: appointmentId,
            previousValues: {
              reference: existingAppointment.reference,
              status: "REQUESTED",
            },
            newValues: {
              reference: existingAppointment.reference,
              status: "UNDER_REVIEW",
              reviewedById: session.user.id,
            },
          },
        });

        return {
          kind: "success" as const,
          appointmentId: existingAppointment.id,
        };
      },
      {
        isolationLevel: "Serializable",
      },
    );

    // 5. Handle expected transaction results.
    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The appointment could not be found.",
      };
    }

    if (result.kind === "not-requested") {
      return {
        success: false,
        message: "Only requested appointments can be moved into review.",
      };
    }

    if (result.kind === "already-updated") {
      return {
        success: false,
        message:
          "This appointment has already been updated. Please refresh and try again.",
      };
    }

    // 6. Refresh the appointments, details and dashboard pages.
    revalidatePath("/admin/appointments");
    revalidatePath(`/admin/appointments/${result.appointmentId}`);
    revalidatePath("/admin/dashboard");

    return {
      success: true,
      message: "Appointment moved into review successfully.",
      appointmentId: result.appointmentId,
    };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2034"
    ) {
      return {
        success: false,
        message:
          "Another appointment change occurred at the same time. Please refresh and try again.",
      };
    }

    console.error("Failed to start appointment review:", error);

    return {
      success: false,
      message: "Unable to start the appointment review. Please try again.",
    };
  }
}
