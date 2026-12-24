"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type AppointmentCancellationReason =
  | "PATIENT_REQUEST"
  | "PROFESSIONAL_UNAVAILABLE"
  | "LOCATION_UNAVAILABLE"
  | "ORGANISATION_CLOSURE"
  | "SCHEDULING_CONFLICT"
  | "DUPLICATE_REQUEST"
  | "SERVICE_UNAVAILABLE"
  | "OTHER";

type CancelAppointmentInput = {
  appointmentId: string;
  cancellationReason: AppointmentCancellationReason;
};

type CancelAppointmentResult = {
  success: boolean;
  message: string;
  appointmentId?: string;
};

const CANCELLATION_REASONS: AppointmentCancellationReason[] = [
  "PATIENT_REQUEST",
  "PROFESSIONAL_UNAVAILABLE",
  "LOCATION_UNAVAILABLE",
  "ORGANISATION_CLOSURE",
  "SCHEDULING_CONFLICT",
  "DUPLICATE_REQUEST",
  "SERVICE_UNAVAILABLE",
  "OTHER",
];

const CANCELLABLE_STATUSES = [
  "REQUESTED",
  "UNDER_REVIEW",
  "PROPOSAL_SENT",
  "CONFIRMED",
] as const;

const WITHDRAWABLE_PROPOSAL_STATUSES = ["DRAFT", "AWAITING_RESPONSE"] as const;

export async function cancelAppointment(
  input: CancelAppointmentInput,
): Promise<CancelAppointmentResult> {
  // 1. Check authentication.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to cancel an appointment.",
    };
  }

  // 2. Check appointment cancellation permission.
  const canCancel = await hasAdminPermission({
    appointments: ["cancel"],
  });

  if (!canCancel) {
    return {
      success: false,
      message: "You are not authorised to cancel appointments.",
    };
  }

  // 3. Clean and validate submitted values.
  const appointmentId =
    typeof input?.appointmentId === "string" ? input.appointmentId.trim() : "";

  const cancellationReason = input?.cancellationReason;

  if (!appointmentId) {
    return {
      success: false,
      message: "Invalid appointment.",
    };
  }

  if (!CANCELLATION_REASONS.includes(cancellationReason)) {
    return {
      success: false,
      message: "Please select a valid cancellation reason.",
    };
  }

  try {
    // 4. Cancel the appointment and update related records
    // in one transaction.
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
            cancellationReason: true,
          },
        });

        if (!existingAppointment) {
          return {
            kind: "not-found" as const,
          };
        }

        if (
          !CANCELLABLE_STATUSES.includes(
            existingAppointment.status as (typeof CANCELLABLE_STATUSES)[number],
          )
        ) {
          return {
            kind: "not-cancellable" as const,
          };
        }

        const cancelledAt = new Date();

        // Use a conditional update to prevent cancelling an
        // appointment that has already changed status.
        const appointmentUpdate = await tx.appointment.updateMany({
          where: {
            id: appointmentId,
            status: {
              in: [...CANCELLABLE_STATUSES],
            },
          },
          data: {
            status: "CANCELLED",
            cancellationReason,
          },
        });

        if (appointmentUpdate.count !== 1) {
          return {
            kind: "not-cancellable" as const,
          };
        }

        // 5. Release held and confirmed reservations.
        const releasedReservations = await tx.appointmentReservation.updateMany(
          {
            where: {
              appointmentId,
              status: {
                in: ["HELD", "CONFIRMED"],
              },
            },
            data: {
              status: "RELEASED",
              expiresAt: null,
            },
          },
        );

        // 6. Withdraw outstanding proposals.
        const outstandingProposals = await tx.appointmentProposal.findMany({
          where: {
            appointmentId,
            status: {
              in: [...WITHDRAWABLE_PROPOSAL_STATUSES],
            },
          },
          select: {
            id: true,
          },
        });

        if (outstandingProposals.length > 0) {
          const proposalIds = outstandingProposals.map(
            (proposal) => proposal.id,
          );

          await tx.appointmentProposal.updateMany({
            where: {
              id: {
                in: proposalIds,
              },
              status: {
                in: [...WITHDRAWABLE_PROPOSAL_STATUSES],
              },
            },
            data: {
              status: "WITHDRAWN",
              withdrawalReason: cancellationReason,
            },
          });

          // Revoke unused response tokens.
          await tx.appointmentResponseToken.updateMany({
            where: {
              proposalId: {
                in: proposalIds,
              },
              usedAt: null,
              revokedAt: null,
            },
            data: {
              revokedAt: cancelledAt,
            },
          });
        }

        // 7. Cancel pending notifications and processing notifications
        // whose provider request has not started.
        //
        // This conditional UPDATE competes with the worker's atomic
        // provider-start update on the same outbox row. Whichever
        // update succeeds first determines whether the email can start.
        const cancelledNotifications = await tx.$queryRaw<{ id: string }[]>`
          UPDATE notification_outbox
          SET
            status = 'CANCELLED'::"NotificationStatus",
            "cancelledAt" = ${cancelledAt},
            "processingStartedAt" = NULL,
            "processingToken" = NULL,
            "providerRequestStartedAt" = NULL,
            "updatedAt" = ${cancelledAt}
          WHERE
            "appointmentId" = ${appointmentId}
            AND (
              status = 'PENDING'::"NotificationStatus"
              OR (
                status = 'PROCESSING'::"NotificationStatus"
                AND "providerRequestStartedAt" IS NULL
              )
            )
          RETURNING id
        `;

        const cancelledNotificationIds = cancelledNotifications.map(
          (notification) => notification.id,
        );

        // Mark corresponding unfinished attempts as cancelled.
        // Only notifications actually cancelled by the UPDATE above
        // are included, so an in-flight provider request is unaffected.
        const cancelledAttempts =
          cancelledNotificationIds.length > 0
            ? await tx.notificationAttempt.updateMany({
                where: {
                  outboxId: {
                    in: cancelledNotificationIds,
                  },
                  status: "PROCESSING",
                },
                data: {
                  status: "CANCELLED",
                  completedAt: cancelledAt,
                  errorMessage:
                    "Notification was cancelled before provider submission.",
                },
              })
            : { count: 0 };

        // 8. Record appointment status history.
        await tx.appointmentStatusHistory.create({
          data: {
            appointmentId,
            previousStatus: existingAppointment.status,
            newStatus: "CANCELLED",
            changedById: session.user.id,
            reason: cancellationReason,
          },
        });

        // 9. Record the cancellation in the audit log.
        await tx.auditLog.create({
          data: {
            actorUserId: session.user.id,
            action: "APPOINTMENT_CANCELLED",
            entityType: "Appointment",
            entityId: appointmentId,
            reason: cancellationReason,

            previousValues: {
              reference: existingAppointment.reference,
              status: existingAppointment.status,
              cancellationReason: existingAppointment.cancellationReason,
            },

            newValues: {
              reference: existingAppointment.reference,
              status: "CANCELLED",
              cancellationReason,
              releasedReservationCount: releasedReservations.count,
              withdrawnProposalCount: outstandingProposals.length,
              cancelledNotificationCount: cancelledNotificationIds.length,
              cancelledNotificationAttemptCount: cancelledAttempts.count,
            },
          },
        });

        return {
          kind: "success" as const,
          appointmentId,
        };
      },
      {
        isolationLevel: "Serializable",
        maxWait: 10_000,
        timeout: 30_000,
      },
    );

    // 10. Handle expected transaction results.
    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The appointment could not be found.",
      };
    }

    if (result.kind === "not-cancellable") {
      return {
        success: false,
        message:
          "This appointment can no longer be cancelled. Please refresh and check its current status.",
      };
    }

    // 11. Refresh appointment and dashboard pages.
    revalidatePath("/admin/appointments");
    revalidatePath(`/admin/appointments/${result.appointmentId}`);
    revalidatePath("/admin/dashboard");

    return {
      success: true,
      message: "Appointment cancelled successfully.",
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

    console.error("Failed to cancel appointment:", error);

    return {
      success: false,
      message: "Unable to cancel the appointment. Please try again.",
    };
  }
}
