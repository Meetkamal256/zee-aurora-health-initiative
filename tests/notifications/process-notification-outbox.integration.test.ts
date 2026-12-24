import { randomUUID } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/db/prisma";
import { encryptNotificationPayload } from "@/lib/notifications/secure-payload";

const { mockSendEmail } = vi.hoisted(() => ({
  mockSendEmail: vi.fn(),
}));

vi.mock("@/lib/email/send-email", () => ({
  sendEmail: mockSendEmail,
}));

import { processNextEmailNotification } from "@/lib/notifications/process-notification-outbox";

const testPrefix = `notification-processor-test-${randomUUID()}`;
const createdIds: string[] = [];

const VALID_EMAIL_PAYLOAD = {
  subject: "Appointment proposal",
  html: "<p>Your appointment proposal is ready.</p>",
  text: "Your appointment proposal is ready.",
};

async function createPendingNotification(
  suffix: string,
  payload: unknown = VALID_EMAIL_PAYLOAD,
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
    if (createdIds.length > 0) {
      await prisma.$transaction(
        async (tx) => {
          await tx.notificationAttempt.deleteMany({
            where: { outboxId: { in: createdIds } },
          });

          await tx.notificationOutbox.deleteMany({
            where: { id: { in: createdIds } },
          });
        },
        {
          maxWait: 10_000,
          timeout: 30_000,
        },
      );
    }
  });

  it("marks a successfully delivered plaintext notification as SENT", async () => {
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
      subject: VALID_EMAIL_PAYLOAD.subject,
      html: VALID_EMAIL_PAYLOAD.html,
      text: VALID_EMAIL_PAYLOAD.text,
      idempotencyKey: notification.idempotencyKey,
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

  it("decrypts an encrypted notification payload before sending the email", async () => {
    mockSendEmail.mockResolvedValue({
      success: true,
      messageId: "resend-encrypted-message-123",
    });

    const encryptedPayload = encryptNotificationPayload({
      ...VALID_EMAIL_PAYLOAD,
    });

    // Confirm the stored payload does not contain the plaintext email body.
    expect(JSON.stringify(encryptedPayload)).not.toContain(
      VALID_EMAIL_PAYLOAD.html,
    );

    const notification = await createPendingNotification(
      "encrypted-success",
      encryptedPayload,
    );

    const result = await processNextEmailNotification();

    expect(result).toEqual({
      status: "SENT",
      notificationId: notification.id,
    });

    // The provider must receive the original decrypted email content.
    expect(mockSendEmail).toHaveBeenCalledTimes(1);

    expect(mockSendEmail).toHaveBeenCalledWith({
      to: "test@example.com",
      subject: VALID_EMAIL_PAYLOAD.subject,
      html: VALID_EMAIL_PAYLOAD.html,
      text: VALID_EMAIL_PAYLOAD.text,
      idempotencyKey: notification.idempotencyKey,
    });

    const updated = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updated?.status).toBe("SENT");

    // The encrypted payload remains encrypted in the database.
    expect(updated?.payload).toMatchObject({
      __encrypted: "aes-256-gcm-v1",
    });

    expect(JSON.stringify(updated?.payload)).not.toContain(
      VALID_EMAIL_PAYLOAD.html,
    );
  });

  it("permanently fails a notification with a tampered encrypted payload", async () => {
    const encryptedPayload = encryptNotificationPayload({
      ...VALID_EMAIL_PAYLOAD,
    });

    // Change the authentication tag so AES-GCM authentication fails.
    const tamperedPayload = {
      ...encryptedPayload,
      authTag: Buffer.alloc(16).toString("base64"),
    };

    const notification = await createPendingNotification(
      "tampered-payload",
      tamperedPayload,
    );

    const result = await processNextEmailNotification();

    expect(result).toMatchObject({
      status: "FAILED",
      notificationId: notification.id,
    });

    // Tampered content must never reach the email provider.
    expect(mockSendEmail).not.toHaveBeenCalled();

    const updated = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updated).toMatchObject({
      status: "FAILED",
      lastError: "Notification email payload could not be decrypted.",
      processingToken: null,
      processingStartedAt: null,
    });

    const attempts = await prisma.notificationAttempt.findMany({
      where: { outboxId: notification.id },
    });

    expect(attempts).toHaveLength(1);

    expect(attempts[0]).toMatchObject({
      attemptNumber: 1,
      status: "FAILED",
      errorMessage: "Notification email payload could not be decrypted.",
    });
  });

  it("permanently fails a notification with a malformed encrypted payload", async () => {
    const malformedPayload = {
      __encrypted: "aes-256-gcm-v1",
      iv: "invalid",
      authTag: "invalid",
      ciphertext: "invalid",
    };

    const notification = await createPendingNotification(
      "malformed-encrypted-payload",
      malformedPayload,
    );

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
      lastError: "Notification email payload could not be decrypted.",
      processingToken: null,
      processingStartedAt: null,
    });
  });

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

    expect(mockSendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: notification.idempotencyKey,
      }),
    );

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

  it("reuses the same idempotency key when a notification is retried", async () => {
    mockSendEmail
      .mockResolvedValueOnce({
        success: false,
        error: "Temporary provider error",
      })
      .mockResolvedValueOnce({
        success: true,
        messageId: "resend-retry-message-123",
      });

    const notification = await createPendingNotification("idempotent-retry");

    // First delivery attempt fails and schedules a retry.
    const firstResult = await processNextEmailNotification();

    expect(firstResult.status).toBe("RETRY_SCHEDULED");

    // Make the notification eligible for its next attempt.
    await prisma.notificationOutbox.update({
      where: { id: notification.id },
      data: {
        scheduledAt: new Date(Date.now() - 60_000),
      },
    });

    // Second delivery attempt succeeds.
    const secondResult = await processNextEmailNotification();

    expect(secondResult).toEqual({
      status: "SENT",
      notificationId: notification.id,
    });

    // Both delivery attempts must use the original outbox idempotency key.
    expect(mockSendEmail).toHaveBeenCalledTimes(2);

    const firstCall = mockSendEmail.mock.calls[0][0];
    const secondCall = mockSendEmail.mock.calls[1][0];

    expect(firstCall.idempotencyKey).toBe(notification.idempotencyKey);
    expect(secondCall.idempotencyKey).toBe(notification.idempotencyKey);
    expect(secondCall.idempotencyKey).toBe(firstCall.idempotencyKey);

    const attempts = await prisma.notificationAttempt.findMany({
      where: { outboxId: notification.id },
      orderBy: { attemptNumber: "asc" },
    });

    expect(attempts).toHaveLength(2);

    expect(attempts[0]).toMatchObject({
      attemptNumber: 1,
      status: "FAILED",
      errorMessage: "Temporary provider error",
    });

    expect(attempts[1]).toMatchObject({
      attemptNumber: 2,
      status: "SENT",
      providerMessageId: "resend-retry-message-123",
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
  });

  it("permanently fails a notification with an invalid plaintext payload", async () => {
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
