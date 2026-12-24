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

const STALE_BEFORE_PROVIDER_SUBMISSION_ERROR =
  "Notification processing was interrupted before provider submission. Email was not sent.";

async function createProcessingNotification(
  suffix: string,
  processingStartedAt = new Date(
    Date.now() - (STALE_NOTIFICATION_TIMEOUT_MINUTES + 1) * 60_000,
  ),
  providerRequestStartedAt: Date | null = null,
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
      providerRequestStartedAt,
    },
  });

  createdIds.push(notification.id);

  return notification;
}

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

  it("recovers a stale notification with an unfinished attempt after provider submission started", async () => {
    const providerRequestStartedAt = new Date(
      Date.now() - (STALE_NOTIFICATION_TIMEOUT_MINUTES + 1) * 60_000,
    );

    const notification = await createProcessingNotification(
      "unfinished",
      undefined,
      providerRequestStartedAt,
    );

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
    expect(updatedNotification?.providerRequestStartedAt).toBeNull();
    expect(updatedNotification?.lastError).toBe(STALE_NOTIFICATION_ERROR);

    // Recovery must preserve the original idempotency key.
    expect(updatedNotification?.idempotencyKey).toBe(
      notification.idempotencyKey,
    );

    const updatedAttempt = await prisma.notificationAttempt.findUnique({
      where: { id: attempt.id },
    });

    expect(updatedAttempt?.status).toBe("FAILED");
    expect(updatedAttempt?.errorMessage).toBe(STALE_NOTIFICATION_ERROR);
    expect(updatedAttempt?.completedAt).toBeInstanceOf(Date);
  });

  it("records an interrupted attempt when no attempt exists and provider submission never started", async () => {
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
      errorMessage: STALE_BEFORE_PROVIDER_SUBMISSION_ERROR,
    });

    const updatedNotification = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updatedNotification?.providerRequestStartedAt).toBeNull();
    expect(updatedNotification?.lastError).toBe(
      STALE_BEFORE_PROVIDER_SUBMISSION_ERROR,
    );
  });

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
    expect(unchanged?.providerRequestStartedAt).toBeNull();
  });

  it("marks a notification FAILED when the maximum attempts are exhausted after provider submission started", async () => {
    const providerRequestStartedAt = new Date(
      Date.now() - (STALE_NOTIFICATION_TIMEOUT_MINUTES + 1) * 60_000,
    );

    const notification = await createProcessingNotification(
      "exhausted",
      undefined,
      providerRequestStartedAt,
    );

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
    expect(updatedNotification?.providerRequestStartedAt).toBeNull();
    expect(updatedNotification?.lastError).toBe(STALE_NOTIFICATION_ERROR);

    const updatedAttempt = await prisma.notificationAttempt.findUnique({
      where: { id: currentAttempt.id },
    });

    expect(updatedAttempt?.status).toBe("FAILED");
    expect(updatedAttempt?.errorMessage).toBe(STALE_NOTIFICATION_ERROR);
  });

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

    expect(attempts).toHaveLength(1);
    expect(attempts[0].id).toBe(attempt.id);
    expect(attempts[0].status).toBe("SENT");
  });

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
    expect(updatedNotification?.providerRequestStartedAt).toBeNull();

    const attempts = await prisma.notificationAttempt.findMany({
      where: { outboxId: notification.id },
    });

    expect(attempts).toHaveLength(1);
    expect(attempts[0].id).toBe(attempt.id);
    expect(attempts[0].status).toBe("FAILED");
  });

  it("recovers no more than the configured batch size per run", async () => {
    const notificationIds: string[] = [];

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

    const firstResult = await recoverStaleNotifications({
      notificationIds,
    });

    expect(firstResult).toEqual({
      recovered: MAX_STALE_NOTIFICATIONS_PER_RECOVERY,
      requeued: MAX_STALE_NOTIFICATIONS_PER_RECOVERY,
      sent: 0,
      failed: 0,
    });

    const remainingAfterFirstRun = await prisma.notificationOutbox.count({
      where: {
        id: { in: notificationIds },
        status: "PROCESSING",
      },
    });

    expect(remainingAfterFirstRun).toBe(1);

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
  }, 30_000);
});
