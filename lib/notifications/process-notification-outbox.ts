import "server-only";

import { prisma } from "@/lib/db/prisma";
import { sendEmail } from "@/lib/email/send-email";

import { claimNextEmailNotification } from "./claim-notification";
import { parseEmailNotificationPayload } from "./email-payload";
import {
  getNotificationRetryDelay,
  MAX_NOTIFICATION_ATTEMPTS,
} from "./retry-policy";

type ProcessingResult =
  | { status: "IDLE" }
  | { status: "SENT"; notificationId: string }
  | { status: "RETRY_SCHEDULED"; notificationId: string; retryAt: Date }
  | { status: "FAILED"; notificationId: string; error: string }
  | { status: "OWNERSHIP_LOST"; notificationId: string };

/**
 * Records the delivery result and updates the outbox atomically.
 *
 * The outbox ownership check happens first. If the worker has lost
 * ownership, its attempt must not be modified.
 */
async function completeNotificationAttempt(input: {
  notificationId: string;
  processingToken: string;
  attemptId: string;
  attemptNumber: number;
  error?: string;
  providerMessageId?: string;
  permanentFailure?: boolean;
}) {
  const now = new Date();

  // Calculate the delay before the next attempt, if one is allowed.
  const retryDelay =
    input.error && !input.permanentFailure
      ? getNotificationRetryDelay(input.attemptNumber)
      : null;

  const permanentlyFailed =
    Boolean(input.error) && (input.permanentFailure || retryDelay === null);

  const retryAt =
    retryDelay !== null && input.error
      ? new Date(now.getTime() + retryDelay * 60_000)
      : null;

  return prisma.$transaction(async (tx) => {
    // Only the worker holding the current processing token may update this job.
    const outboxUpdate = await tx.notificationOutbox.updateMany({
      where: {
        id: input.notificationId,
        status: "PROCESSING",
        processingToken: input.processingToken,
      },
      data: input.error
        ? permanentlyFailed
          ? {
              status: "FAILED",
              processedAt: now,
              lastError: input.error,
              processingStartedAt: null,
              processingToken: null,
            }
          : {
              status: "PENDING",
              scheduledAt: retryAt!,
              lastError: input.error,
              processingStartedAt: null,
              processingToken: null,
            }
        : {
            status: "SENT",
            processedAt: now,
            sentAt: now,
            lastError: null,
            processingStartedAt: null,
            processingToken: null,
          },
    });

    // Do not modify the attempt if this worker no longer owns the notification.
    if (outboxUpdate.count !== 1) {
      return {
        ownershipRetained: false,
        retryAt: null,
        permanentlyFailed: false,
      };
    }

    // The outbox update and attempt update commit or roll back together.
    await tx.notificationAttempt.update({
      where: { id: input.attemptId },
      data: {
        status: input.error ? "FAILED" : "SENT",
        completedAt: now,
        providerMessageId: input.providerMessageId,
        errorMessage: input.error ?? null,
      },
    });

    return {
      ownershipRetained: true,
      retryAt,
      permanentlyFailed,
    };
  });
}

/**
 * Records a delivery failure and determines whether the notification
 * should be retried or permanently marked as failed.
 */
async function handleDeliveryFailure(input: {
  notificationId: string;
  processingToken: string;
  attemptId: string;
  attemptNumber: number;
  error: string;
}): Promise<ProcessingResult> {
  const completion = await completeNotificationAttempt({
    ...input,
    permanentFailure: false,
  });

  if (!completion.ownershipRetained) {
    return {
      status: "OWNERSHIP_LOST",
      notificationId: input.notificationId,
    };
  }

  if (completion.permanentlyFailed) {
    return {
      status: "FAILED",
      notificationId: input.notificationId,
      error: input.error,
    };
  }

  return {
    status: "RETRY_SCHEDULED",
    notificationId: input.notificationId,
    retryAt: completion.retryAt!,
  };
}

/**
 * Claims and processes one pending email notification.
 *
 * This function does not run continuously. A background worker will
 * eventually call it repeatedly to process queued notifications.
 */
export async function processNextEmailNotification(): Promise<ProcessingResult> {
  const notification = await claimNextEmailNotification();

  // No eligible notification is currently waiting.
  if (!notification) {
    return { status: "IDLE" };
  }

  // Validate the recipient and stored email content before sending.
  const recipientEmail = notification.recipientEmail?.trim();
  const payload = parseEmailNotificationPayload(notification.payload);

  // Determine the next attempt number from the notification's history.
  const attemptNumber =
    (await prisma.notificationAttempt.count({
      where: { outboxId: notification.id },
    })) + 1;

  // Never create an additional attempt beyond the configured limit.
  if (attemptNumber > MAX_NOTIFICATION_ATTEMPTS) {
    const error = "Maximum notification attempts exceeded.";

    const update = await prisma.notificationOutbox.updateMany({
      where: {
        id: notification.id,
        status: "PROCESSING",
        processingToken: notification.processingToken,
      },
      data: {
        status: "FAILED",
        processedAt: new Date(),
        lastError: error,
        processingStartedAt: null,
        processingToken: null,
      },
    });

    return update.count === 1
      ? { status: "FAILED", notificationId: notification.id, error }
      : { status: "OWNERSHIP_LOST", notificationId: notification.id };
  }

  // Create an attempt record before contacting the email provider.
  const attempt = await prisma.notificationAttempt.create({
    data: {
      outboxId: notification.id,
      attemptNumber,
      status: "PROCESSING",
    },
  });

  // Invalid recipients and payloads cannot be fixed by retrying.
  if (!recipientEmail || !payload) {
    const error = !recipientEmail
      ? "Notification recipient email is missing."
      : "Notification email payload is invalid.";

    const completion = await completeNotificationAttempt({
      notificationId: notification.id,
      processingToken: notification.processingToken,
      attemptId: attempt.id,
      attemptNumber,
      error,
      permanentFailure: true,
    });

    return completion.ownershipRetained
      ? { status: "FAILED", notificationId: notification.id, error }
      : { status: "OWNERSHIP_LOST", notificationId: notification.id };
  }

  // Only the actual email request is inside this try/catch.
  // Database completion errors must not be mistaken for email delivery failures.
  let deliveryResult;

  try {
    deliveryResult = await sendEmail({
      to: recipientEmail,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown email delivery error.";

    return handleDeliveryFailure({
      notificationId: notification.id,
      processingToken: notification.processingToken,
      attemptId: attempt.id,
      attemptNumber,
      error: message,
    });
  }

  // Resend may return an error without throwing an exception.
  if (!deliveryResult.success) {
    return handleDeliveryFailure({
      notificationId: notification.id,
      processingToken: notification.processingToken,
      attemptId: attempt.id,
      attemptNumber,
      error:
        deliveryResult.error ??
        "Email provider returned an unsuccessful response.",
    });
  }

  // Record successful delivery separately from the provider request.
  const completion = await completeNotificationAttempt({
    notificationId: notification.id,
    processingToken: notification.processingToken,
    attemptId: attempt.id,
    attemptNumber,
    providerMessageId: deliveryResult.messageId,
  });

  return completion.ownershipRetained
    ? { status: "SENT", notificationId: notification.id }
    : { status: "OWNERSHIP_LOST", notificationId: notification.id };
}
