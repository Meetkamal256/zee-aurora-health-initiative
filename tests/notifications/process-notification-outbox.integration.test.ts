import { randomUUID } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/db/prisma";

const { mockSendEmail } = vi.hoisted(() => ({
  mockSendEmail: vi.fn(),
}));

vi.mock("@/lib/email/send-email", () => ({
  sendEmail: mockSendEmail,
}));

import { processNextEmailNotification } from "@/lib/notifications/process-notification-outbox";

const testPrefix = `notification-processor-test-${randomUUID()}`;
const createdIds: string[] = [];

async function createPendingNotification(
  suffix: string,
  payload: unknown = {
    subject: "Appointment proposal",
    html: "<p>Your appointment proposal is ready.</p>",
    text: "Your appointment proposal is ready.",
  },
) {
  const notification = await prisma.notificationOutbox.create({
    data: {
      type: "GENERAL",
      channel: "EMAIL",
      recipientEmail: "test@example.com",
      templateKey: "test-email",
      payload: payload as object,
      idempotencyKey: `${testPrefix}-${suffix}`,
      scheduledAt: new Date(Date.now() - 60_000),
    },
  });

  createdIds.push(notification.id);

  return notification;
}

describe("Notification outbox processor integration", () => {
  beforeEach(() => {
    mockSendEmail.mockReset();
  });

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

  // A successful email should update both the attempt and outbox records.
  it("marks a successfully delivered notification as SENT", async () => {
    mockSendEmail.mockResolvedValue({
      success: true,
      messageId: "resend-test-message-123",
    });

    const notification = await createPendingNotification("success");

    const result = await processNextEmailNotification();

    expect(result).toEqual({
      status: "SENT",
      notificationId: notification.id,
    });

    expect(mockSendEmail).toHaveBeenCalledWith({
      to: "test@example.com",
      subject: "Appointment proposal",
      html: "<p>Your appointment proposal is ready.</p>",
      text: "Your appointment proposal is ready.",
    });

    const updated = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updated).toMatchObject({
      status: "SENT",
      lastError: null,
      processingToken: null,
      processingStartedAt: null,
    });

    expect(updated?.sentAt).toBeInstanceOf(Date);

    const attempts = await prisma.notificationAttempt.findMany({
      where: { outboxId: notification.id },
    });

    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      attemptNumber: 1,
      status: "SENT",
      providerMessageId: "resend-test-message-123",
    });
  });

  // A temporary delivery failure should schedule the first retry.
  it("schedules a retry after a temporary email failure", async () => {
    mockSendEmail.mockResolvedValue({
      success: false,
      error: "Temporary provider error",
    });

    const notification = await createPendingNotification("retry");

    const beforeProcessing = Date.now();
    const result = await processNextEmailNotification();

    expect(result.status).toBe("RETRY_SCHEDULED");

    if (result.status !== "RETRY_SCHEDULED") {
      throw new Error("Expected a retry to be scheduled.");
    }

    expect(result.notificationId).toBe(notification.id);

    const delay = result.retryAt.getTime() - beforeProcessing;

    expect(delay).toBeGreaterThanOrEqual(60_000);
    expect(delay).toBeLessThan(65_000);

    const updated = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updated).toMatchObject({
      status: "PENDING",
      lastError: "Temporary provider error",
      processingToken: null,
      processingStartedAt: null,
    });

    expect(updated?.scheduledAt.getTime()).toBe(result.retryAt.getTime());

    const attempts = await prisma.notificationAttempt.findMany({
      where: { outboxId: notification.id },
    });

    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      attemptNumber: 1,
      status: "FAILED",
      errorMessage: "Temporary provider error",
    });
  });

  // Invalid payloads must fail without calling the email provider.
  it("permanently fails a notification with an invalid payload", async () => {
    const notification = await createPendingNotification("invalid-payload", {
      subject: "Missing HTML body",
    });

    const result = await processNextEmailNotification();

    expect(result).toMatchObject({
      status: "FAILED",
      notificationId: notification.id,
    });

    expect(mockSendEmail).not.toHaveBeenCalled();

    const updated = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updated).toMatchObject({
      status: "FAILED",
      lastError: "Notification email payload is invalid.",
      processingToken: null,
      processingStartedAt: null,
    });
  });
});
