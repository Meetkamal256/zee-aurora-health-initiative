import { randomUUID } from "node:crypto";

import { afterAll, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db/prisma";
import {
  recoverStaleNotifications,
  STALE_NOTIFICATION_TIMEOUT_MINUTES,
  MAX_STALE_NOTIFICATIONS_PER_RECOVERY,
} from "@/lib/notifications/recover-stale-notifications";

const testPrefix = `notification-recovery-test-${randomUUID()}`;

const createdIds: string[] = [];

const STALE_NOTIFICATION_ERROR =
  "Notification processing was interrupted. Email delivery outcome is unknown.";

/**
 * Creates a notification that is already PROCESSING.
 * By default, its processing start time is older than the recovery timeout.
 */
async function createProcessingNotification(
  suffix: string,
  processingStartedAt = new Date(
    Date.now() - (STALE_NOTIFICATION_TIMEOUT_MINUTES + 1) * 60_000,
  ),
) {
  const notification = await prisma.notificationOutbox.create({
    data: {
      type: "GENERAL",
      channel: "EMAIL",
      status: "PROCESSING",
      recipientEmail: "test@example.com",
      templateKey: "test-email",
      payload: {
        subject: "Notification recovery test",
        html: "<p>Testing notification recovery.</p>",
      },
      idempotencyKey: `${testPrefix}-${suffix}`,
      scheduledAt: new Date(Date.now() - 60_000),
      processingStartedAt,
      processingToken: randomUUID(),
    },
  });

  createdIds.push(notification.id);

  return notification;
}

/**
 * Creates an attempt belonging to a notification.
 * This lets us simulate workers that crashed at different stages.
 */
async function createAttempt(
  outboxId: string,
  attemptNumber: number,
  status: "PROCESSING" | "FAILED" | "SENT",
) {
  return prisma.notificationAttempt.create({
    data: {
      outboxId,
      attemptNumber,
      status,
      ...(status === "PROCESSING" ? {} : { completedAt: new Date() }),
    },
  });
}

describe("Stale notification recovery integration", () => {
  afterAll(async () => {
    // Delete attempts before their parent notifications to respect the foreign key.
    if (createdIds.length > 0) {
      await prisma.$transaction(async (tx) => {
        await tx.notificationAttempt.deleteMany({
          where: { outboxId: { in: createdIds } },
        });

        await tx.notificationOutbox.deleteMany({
          where: { id: { in: createdIds } },
        });
      });
    }
  });

  // An unfinished attempt should be marked FAILED and the notification requeued.
  it("recovers a stale notification with an unfinished attempt", async () => {
    const notification = await createProcessingNotification("unfinished");
    const attempt = await createAttempt(notification.id, 1, "PROCESSING");

    const result = await recoverStaleNotifications({
      notificationIds: [notification.id],
    });

    expect(result).toEqual({
      recovered: 1,
      requeued: 1,
      sent: 0,
      failed: 0,
    });

    const updatedNotification = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updatedNotification?.status).toBe("PENDING");
    expect(updatedNotification?.processingToken).toBeNull();
    expect(updatedNotification?.processingStartedAt).toBeNull();
    expect(updatedNotification?.lastError).toBe(STALE_NOTIFICATION_ERROR);

    const updatedAttempt = await prisma.notificationAttempt.findUnique({
      where: { id: attempt.id },
    });

    expect(updatedAttempt?.status).toBe("FAILED");
    expect(updatedAttempt?.errorMessage).toBe(STALE_NOTIFICATION_ERROR);
    expect(updatedAttempt?.completedAt).toBeInstanceOf(Date);
  });

  // If the worker crashed before creating an attempt, recovery must create one.
  it("records an interrupted attempt when no attempt exists", async () => {
    const notification = await createProcessingNotification("no-attempt");

    const result = await recoverStaleNotifications({
      notificationIds: [notification.id],
    });

    expect(result).toEqual({
      recovered: 1,
      requeued: 1,
      sent: 0,
      failed: 0,
    });

    const attempts = await prisma.notificationAttempt.findMany({
      where: { outboxId: notification.id },
    });

    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      attemptNumber: 1,
      status: "FAILED",
      errorMessage: STALE_NOTIFICATION_ERROR,
    });
  });

  // A notification still within the 10-minute processing window must be untouched.
  it("does not recover a notification that is not yet stale", async () => {
    const recentStart = new Date(Date.now() - 2 * 60_000);
    const notification = await createProcessingNotification(
      "recent",
      recentStart,
    );

    const result = await recoverStaleNotifications({
      notificationIds: [notification.id],
    });

    expect(result).toEqual({
      recovered: 0,
      requeued: 0,
      sent: 0,
      failed: 0,
    });

    const unchanged = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(unchanged?.status).toBe("PROCESSING");
    expect(unchanged?.processingToken).toBe(notification.processingToken);
    expect(unchanged?.processingStartedAt).toEqual(recentStart);
  });

  // Once the fifth attempt is interrupted, no further retry should be scheduled.
  it("marks a notification FAILED when the maximum attempts are exhausted", async () => {
    const notification = await createProcessingNotification("exhausted");

    // Simulate four previous failed attempts before the current interrupted attempt.
    for (let attemptNumber = 1; attemptNumber <= 4; attemptNumber++) {
      await createAttempt(notification.id, attemptNumber, "FAILED");
    }

    const currentAttempt = await createAttempt(
      notification.id,
      5,
      "PROCESSING",
    );

    const result = await recoverStaleNotifications({
      notificationIds: [notification.id],
    });

    expect(result).toEqual({
      recovered: 1,
      requeued: 0,
      sent: 0,
      failed: 1,
    });

    const updatedNotification = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updatedNotification?.status).toBe("FAILED");
    expect(updatedNotification?.processingToken).toBeNull();
    expect(updatedNotification?.processingStartedAt).toBeNull();
    expect(updatedNotification?.lastError).toBe(STALE_NOTIFICATION_ERROR);

    const updatedAttempt = await prisma.notificationAttempt.findUnique({
      where: { id: currentAttempt.id },
    });

    expect(updatedAttempt?.status).toBe("FAILED");
    expect(updatedAttempt?.errorMessage).toBe(STALE_NOTIFICATION_ERROR);
  });

  // A SENT attempt means the provider accepted the email.
  // Recovery must reconcile the outbox instead of sending it again.
  it("marks the outbox SENT when the latest attempt was already successful", async () => {
    const notification = await createProcessingNotification("already-sent");
    const attempt = await createAttempt(notification.id, 1, "SENT");

    const result = await recoverStaleNotifications({
      notificationIds: [notification.id],
    });

    expect(result).toEqual({
      recovered: 1,
      requeued: 0,
      sent: 1,
      failed: 0,
    });

    const updatedNotification = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updatedNotification?.status).toBe("SENT");
    expect(updatedNotification?.sentAt).toBeInstanceOf(Date);
    expect(updatedNotification?.processedAt).toBeInstanceOf(Date);
    expect(updatedNotification?.processingToken).toBeNull();
    expect(updatedNotification?.processingStartedAt).toBeNull();
    expect(updatedNotification?.lastError).toBeNull();

    const attempts = await prisma.notificationAttempt.findMany({
      where: { outboxId: notification.id },
    });

    // Recovery must not create another attempt for an already-sent email.
    expect(attempts).toHaveLength(1);
    expect(attempts[0].id).toBe(attempt.id);
    expect(attempts[0].status).toBe("SENT");
  });

  // An already recorded failure should be reused, not duplicated.
  it("reuses the latest failed attempt when recovering a notification", async () => {
    const notification = await createProcessingNotification("already-failed");

    const attempt = await createAttempt(notification.id, 1, "FAILED");

    const result = await recoverStaleNotifications({
      notificationIds: [notification.id],
    });

    expect(result).toEqual({
      recovered: 1,
      requeued: 1,
      sent: 0,
      failed: 0,
    });

    const updatedNotification = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updatedNotification?.status).toBe("PENDING");
    expect(updatedNotification?.processingToken).toBeNull();
    expect(updatedNotification?.processingStartedAt).toBeNull();

    const attempts = await prisma.notificationAttempt.findMany({
      where: { outboxId: notification.id },
    });

    // The existing failed attempt should be reused without creating a duplicate.
    expect(attempts).toHaveLength(1);
    expect(attempts[0].id).toBe(attempt.id);
    expect(attempts[0].status).toBe("FAILED");
  });

  // Recovery must process only the configured batch size per run.
  // Remaining stale notifications should be recovered by subsequent runs.
  it(
    "recovers no more than the configured batch size per run",
    async () => {
      const notificationIds: string[] = [];

      // Create one more stale notification than the recovery batch limit.
      for (
        let index = 0;
        index < MAX_STALE_NOTIFICATIONS_PER_RECOVERY + 1;
        index++
      ) {
        const notification = await createProcessingNotification(
          `batch-limit-${index}`,
        );

        notificationIds.push(notification.id);
      }

      // The first run should recover exactly the configured batch size.
      const firstResult = await recoverStaleNotifications({
        notificationIds,
      });

      expect(firstResult).toEqual({
        recovered: MAX_STALE_NOTIFICATIONS_PER_RECOVERY,
        requeued: MAX_STALE_NOTIFICATIONS_PER_RECOVERY,
        sent: 0,
        failed: 0,
      });

      // One notification should still be PROCESSING.
      const remainingAfterFirstRun = await prisma.notificationOutbox.count({
        where: {
          id: { in: notificationIds },
          status: "PROCESSING",
        },
      });
      
      expect(remainingAfterFirstRun).toBe(1);
      
      // A second run should recover the remaining notification.
      const secondResult = await recoverStaleNotifications({
        notificationIds,
      });
      
      expect(secondResult).toEqual({
        recovered: 1,
        requeued: 1,
        sent: 0,
        failed: 0,
      });
      
      const remainingAfterSecondRun = await prisma.notificationOutbox.count({
        where: {
          id: { in: notificationIds },
          status: "PROCESSING",
        },
      });
      expect(remainingAfterSecondRun).toBe(0);
    },
    30_000,
  );
});

