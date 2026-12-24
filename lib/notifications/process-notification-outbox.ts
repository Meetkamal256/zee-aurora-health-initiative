import "server-only";

import { prisma } from "@/lib/db/prisma";
import { sendEmail } from "@/lib/email/send-email";

import { claimNextEmailNotification } from "./claim-notification";
import { decryptNotificationPayload } from "./secure-payload";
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
  | { status: "CANCELLED"; notificationId: string }
  | { status: "OWNERSHIP_LOST"; notificationId: string };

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
              providerRequestStartedAt: null,
            }
          : {
              status: "PENDING",
              scheduledAt: retryAt!,
              lastError: input.error,
              processingStartedAt: null,
              processingToken: null,
              providerRequestStartedAt: null,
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

    if (outboxUpdate.count !== 1) {
      return {
        ownershipRetained: false,
        retryAt: null,
        permanentlyFailed: false,
      };
    }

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
 * Records that the worker is about to submit the email to the provider.
 *
 * This update and appointment cancellation compete on the same outbox row.
 * If cancellation wins first, the worker must not call the provider.
 */
async function startProviderRequest(input: {
  notificationId: string;
  processingToken: string;
  attemptId: string;
}): Promise<"STARTED" | "CANCELLED" | "OWNERSHIP_LOST"> {
  return prisma.$transaction(async (tx) => {
    const update = await tx.notificationOutbox.updateMany({
      where: {
        id: input.notificationId,
        status: "PROCESSING",
        processingToken: input.processingToken,
        providerRequestStartedAt: null,
      },
      data: {
        providerRequestStartedAt: new Date(),
      },
    });

    if (update.count === 1) {
      return "STARTED";
    }

    const notification = await tx.notificationOutbox.findUnique({
      where: { id: input.notificationId },
      select: { status: true },
    });

    if (notification?.status === "CANCELLED") {
      // Cancellation may have happened before the attempt was created.
      // Only change an attempt that is still awaiting provider submission.
      await tx.notificationAttempt.updateMany({
        where: {
          id: input.attemptId,
          status: "PROCESSING",
        },
        data: {
          status: "CANCELLED",
          completedAt: new Date(),
          errorMessage:
            "Notification was cancelled before provider submission.",
        },
      });

      return "CANCELLED";
    }

    return "OWNERSHIP_LOST";
  });
}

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
 */
export async function processNextEmailNotification(): Promise<ProcessingResult> {
  const notification = await claimNextEmailNotification();

  if (!notification) {
    return { status: "IDLE" };
  }

  const recipientEmail = notification.recipientEmail?.trim();

  // Decrypt encrypted payloads before validating them.
  // Existing plaintext notification payloads remain supported.
  let payload: ReturnType<typeof parseEmailNotificationPayload> = null;
  let payloadDecryptionError = false;

  try {
    const decryptedPayload = decryptNotificationPayload(notification.payload);

    payload = parseEmailNotificationPayload(decryptedPayload);
  } catch {
    // Do not log the payload or response token if decryption fails.
    payloadDecryptionError = true;
  }

  const attemptNumber =
    (await prisma.notificationAttempt.count({
      where: { outboxId: notification.id },
    })) + 1;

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
        providerRequestStartedAt: null,
      },
    });

    return update.count === 1
      ? { status: "FAILED", notificationId: notification.id, error }
      : { status: "OWNERSHIP_LOST", notificationId: notification.id };
  }

  // Create an attempt record before processing the notification.
  const attempt = await prisma.notificationAttempt.create({
    data: {
      outboxId: notification.id,
      attemptNumber,
      status: "PROCESSING",
    },
  });

  // Invalid or undecryptable payloads must never reach the email provider.
  if (!recipientEmail || !payload) {
    const error = !recipientEmail
      ? "Notification recipient email is missing."
      : payloadDecryptionError
        ? "Notification email payload could not be decrypted."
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

  // Atomically mark the provider request as started.
  // If cancellation already won, the provider is never called.
  const providerStart = await startProviderRequest({
    notificationId: notification.id,
    processingToken: notification.processingToken,
    attemptId: attempt.id,
  });

  if (providerStart === "CANCELLED") {
    return {
      status: "CANCELLED",
      notificationId: notification.id,
    };
  }

  if (providerStart === "OWNERSHIP_LOST") {
    return {
      status: "OWNERSHIP_LOST",
      notificationId: notification.id,
    };
  }

  // Submit the decrypted and validated email to the provider.
  let deliveryResult;

  try {
    deliveryResult = await sendEmail({
      to: recipientEmail,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
      idempotencyKey: notification.idempotencyKey,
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

  // Record successful delivery only if this worker still owns the notification.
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
