import "server-only";

import { prisma } from "@/lib/db/prisma";

import {
  getNotificationRetryDelay,
  MAX_NOTIFICATION_ATTEMPTS,
} from "./retry-policy";

// A notification is considered abandoned after 10 minutes without progress.
export const STALE_NOTIFICATION_TIMEOUT_MINUTES = 10;

// Prevent one recovery run from processing an unbounded number of records.
export const MAX_STALE_NOTIFICATIONS_PER_RECOVERY = 20;

const STALE_NOTIFICATION_ERROR =
  "Notification processing was interrupted. Email delivery outcome is unknown.";

const STALE_BEFORE_PROVIDER_SUBMISSION_ERROR =
  "Notification processing was interrupted before provider submission. Email was not sent.";

type RecoverStaleNotificationsInput = {
  // Optional filter allows integration tests to recover only their own records.
  // When omitted, the function checks all stale notifications.
  notificationIds?: string[];
};

/**
 * Finds notifications abandoned by crashed or interrupted workers.
 *
 * Notifications are locked with SKIP LOCKED so concurrent recovery workers
 * cannot recover the same notification simultaneously.
 */
export async function recoverStaleNotifications(
  input: RecoverStaleNotificationsInput = {},
) {
  const now = new Date();

  const staleBefore = new Date(
    now.getTime() - STALE_NOTIFICATION_TIMEOUT_MINUTES * 60_000,
  );

  // An explicitly empty list means there is nothing to recover.
  if (input.notificationIds?.length === 0) {
    return { recovered: 0, requeued: 0, sent: 0, failed: 0 };
  }

  return prisma.$transaction(
    async (tx) => {
      // Select only stale notifications. SKIP LOCKED prevents another
      // recovery worker from selecting records currently being recovered.
      // LIMIT ensures each recovery run processes a bounded batch.
      const staleNotifications = input.notificationIds
        ? await tx.$queryRaw<
            {
              id: string;
              processingToken: string | null;
              processingStartedAt: Date;
              providerRequestStartedAt: Date | null;
            }[]
          >`
            SELECT
              id,
              "processingToken",
              "processingStartedAt",
              "providerRequestStartedAt"
            FROM notification_outbox
            WHERE status = 'PROCESSING'::"NotificationStatus"
              AND "processingStartedAt" IS NOT NULL
              AND "processingStartedAt" <= ${staleBefore}
              AND id = ANY(${input.notificationIds}::text[])
            ORDER BY "processingStartedAt" ASC
            LIMIT ${MAX_STALE_NOTIFICATIONS_PER_RECOVERY}
            FOR UPDATE SKIP LOCKED
          `
        : await tx.$queryRaw<
            {
              id: string;
              processingToken: string | null;
              processingStartedAt: Date;
              providerRequestStartedAt: Date | null;
            }[]
          >`
            SELECT
              id,
              "processingToken",
              "processingStartedAt",
              "providerRequestStartedAt"
            FROM notification_outbox
            WHERE status = 'PROCESSING'::"NotificationStatus"
              AND "processingStartedAt" IS NOT NULL
              AND "processingStartedAt" <= ${staleBefore}
            ORDER BY "processingStartedAt" ASC
            LIMIT ${MAX_STALE_NOTIFICATIONS_PER_RECOVERY}
            FOR UPDATE SKIP LOCKED
          `;

      let requeued = 0;
      let sent = 0;
      let failed = 0;

      for (const notification of staleNotifications) {
        // Find the latest attempt to determine where the worker stopped.
        const latestAttempt = await tx.notificationAttempt.findFirst({
          where: { outboxId: notification.id },
          orderBy: { attemptNumber: "desc" },
        });

        // If the email provider already accepted the email, reconcile the
        // outbox instead of retrying and potentially sending a duplicate.
        if (latestAttempt?.status === "SENT") {
          const sentAt = latestAttempt.completedAt ?? now;

          const update = await tx.notificationOutbox.updateMany({
            where: {
              id: notification.id,
              status: "PROCESSING",
              processingToken: notification.processingToken,
            },
            data: {
              status: "SENT",
              processedAt: sentAt,
              sentAt,
              lastError: null,
              processingStartedAt: null,
              processingToken: null,
            },
          });

          if (update.count !== 1) {
            throw new Error(
              `Could not reconcile notification ${notification.id}: processing ownership changed.`,
            );
          }

          sent++;
          continue;
        }

        let interruptedAttemptNumber: number;
        let recoveryError: string;

        if (latestAttempt?.status === "PROCESSING") {
          // An attempt exists, but its worker did not finish recording the result.
          interruptedAttemptNumber = latestAttempt.attemptNumber;

          // Without a provider-start timestamp, the worker never began
          // submitting the email. Otherwise, delivery outcome is uncertain.
          recoveryError = notification.providerRequestStartedAt
            ? STALE_NOTIFICATION_ERROR
            : STALE_BEFORE_PROVIDER_SUBMISSION_ERROR;

          await tx.notificationAttempt.update({
            where: { id: latestAttempt.id },
            data: {
              status: "FAILED",
              completedAt: now,
              errorMessage: recoveryError,
            },
          });
        } else if (latestAttempt?.status === "FAILED") {
          // The attempt already recorded a delivery failure.
          // Reuse it instead of creating another attempt for the same failure.
          interruptedAttemptNumber = latestAttempt.attemptNumber;
          recoveryError =
            latestAttempt.errorMessage ?? STALE_NOTIFICATION_ERROR;
        } else {
          // The worker may have crashed after claiming the notification
          // but before creating its first attempt record.
          interruptedAttemptNumber = 1;

          recoveryError = notification.providerRequestStartedAt
            ? STALE_NOTIFICATION_ERROR
            : STALE_BEFORE_PROVIDER_SUBMISSION_ERROR;

          await tx.notificationAttempt.create({
            data: {
              outboxId: notification.id,
              attemptNumber: interruptedAttemptNumber,
              status: "FAILED",
              attemptedAt: notification.processingStartedAt,
              completedAt: now,
              errorMessage: recoveryError,
            },
          });
        }

        // Determine whether another delivery attempt is allowed.
        const retryDelay = getNotificationRetryDelay(interruptedAttemptNumber);

        const permanentlyFailed =
          interruptedAttemptNumber >= MAX_NOTIFICATION_ATTEMPTS ||
          retryDelay === null;

        // Clear the old worker's ownership and provider-start timestamp
        // when recovering the notification.
        const update = await tx.notificationOutbox.updateMany({
          where: {
            id: notification.id,
            status: "PROCESSING",
            processingToken: notification.processingToken,
          },
          data: permanentlyFailed
            ? {
                status: "FAILED",
                processedAt: now,
                lastError: recoveryError,
                processingStartedAt: null,
                processingToken: null,
                providerRequestStartedAt: null,
              }
            : {
                status: "PENDING",
                scheduledAt: new Date(now.getTime() + retryDelay * 60_000),
                processedAt: null,
                lastError: recoveryError,
                processingStartedAt: null,
                processingToken: null,
                providerRequestStartedAt: null,
              },
        });

        // Roll back the transaction if processing ownership unexpectedly changed.
        if (update.count !== 1) {
          throw new Error(
            `Could not recover notification ${notification.id}: processing ownership changed.`,
          );
        }

        if (permanentlyFailed) {
          failed++;
        } else {
          requeued++;
        }
      }

      return {
        recovered: staleNotifications.length,
        requeued,
        sent,
        failed,
      };
    },
    {
      // Allow enough time for the bounded recovery batch to finish.
      maxWait: 10_000,
      timeout: 30_000,
    },
  );
}
