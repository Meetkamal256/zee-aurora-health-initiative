import { randomUUID } from "node:crypto";

import { afterAll, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db/prisma";
import { claimNextEmailNotification } from "@/lib/notifications/claim-notification";

const testPrefix = `notification-claim-test-${randomUUID()}`;

const createdIds: string[] = [];

async function createPendingNotification(
  suffix: string,
  scheduledAt = new Date(Date.now() - 60_000),
) {
  const notification = await prisma.notificationOutbox.create({
    data: {
      type: "GENERAL",
      channel: "EMAIL",
      recipientEmail: "test@example.com",
      templateKey: "test-email",
      payload: {
        subject: "Notification test",
        html: "<p>Testing notification claiming.</p>",
      },
      idempotencyKey: `${testPrefix}-${suffix}`,
      scheduledAt,
    },
  });

  createdIds.push(notification.id);

  return notification;
}

describe("Notification claiming integration", () => {
  afterAll(async () => {
    // Remove test attempts before their parent notification records.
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

  // An eligible pending email should be claimed and marked PROCESSING.
  it("claims an eligible pending email notification", async () => {
    const notification = await createPendingNotification("eligible");

    const claimed = await claimNextEmailNotification();

    expect(claimed).not.toBeNull();
    expect(claimed?.id).toBe(notification.id);
    expect(claimed?.processingToken).toBeTruthy();
    expect(claimed?.idempotencyKey).toBe(notification.idempotencyKey);

    const updated = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updated).toMatchObject({
      status: "PROCESSING",
      processingToken: claimed?.processingToken,
    });

    expect(updated?.processingStartedAt).toBeInstanceOf(Date);
  });

  // Future notifications must remain pending until their scheduled time.
  it("does not claim a notification scheduled for the future", async () => {
    const notification = await createPendingNotification(
      "future",
      new Date(Date.now() + 60 * 60 * 1000),
    );

    const claimed = await claimNextEmailNotification();

    expect(claimed).toBeNull();

    const unchanged = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(unchanged?.status).toBe("PENDING");
    expect(unchanged?.processingToken).toBeNull();
  });

  // Concurrent workers must claim different notifications.
  it("does not allow concurrent workers to claim the same notification", async () => {
    const first = await createPendingNotification("concurrent-1");
    const second = await createPendingNotification("concurrent-2");

    const results = await Promise.all([
      claimNextEmailNotification(),
      claimNextEmailNotification(),
    ]);

    const claimedIds = results
      .filter((result) => result !== null)
      .map((result) => result.id);

    expect(claimedIds).toHaveLength(2);
    expect(new Set(claimedIds).size).toBe(2);
    expect(claimedIds).toContain(first.id);
    expect(claimedIds).toContain(second.id);
  });
});
