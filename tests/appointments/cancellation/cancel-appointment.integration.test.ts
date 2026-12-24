import { randomUUID } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/db/prisma";
import {
  cleanupAppointmentAvailabilityFixture,
  createAppointmentAvailabilityFixture,
} from "../fixtures/appointment-availability";

const {
  mockGetAdminSession,
  mockHasAdminPermission,
  mockRevalidatePath,
  mockSendEmail,
} = vi.hoisted(() => ({
  mockGetAdminSession: vi.fn(),
  mockHasAdminPermission: vi.fn(),
  mockRevalidatePath: vi.fn(),
  mockSendEmail: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getAdminSession: mockGetAdminSession,
  hasAdminPermission: mockHasAdminPermission,
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
}));

vi.mock("@/lib/email/send-email", () => ({
  sendEmail: mockSendEmail,
}));

import { cancelAppointment } from "@/app/admin/(portal)/appointments/actions/cancel-appointment";
import { processNextEmailNotification } from "@/lib/notifications/process-notification-outbox";

const testPrefix = `appointment-cancellation-test-${randomUUID()}`;

const createdAppointmentIds: string[] = [];
const createdNotificationIds: string[] = [];

const fixtures: Awaited<
  ReturnType<typeof createAppointmentAvailabilityFixture>
>[] = [];

async function createTestAppointment() {
  const fixture = await createAppointmentAvailabilityFixture();
  fixtures.push(fixture);

  mockGetAdminSession.mockResolvedValue({
    user: {
      id: fixture.userId,
      role: "admin",
    },
  });

  mockHasAdminPermission.mockResolvedValue(true);

  const appointment = await prisma.appointment.create({
    data: {
      source: "ADMIN",
      status: "REQUESTED",
      patientName: "Test Patient",
      patientEmail: "patient@example.com",
      patientPhone: "+2348000000000",
      contactName: "Test Patient",
      contactEmail: "patient@example.com",
      contactPhone: "+2348000000000",
      serviceId: fixture.serviceId,
      mode: fixture.mode,
      appointmentModeSnapshot: fixture.mode,
      serviceNameSnapshot: "Test Service",
      serviceDurationMinutesSnapshot: 60,
      createdById: fixture.userId,
      ownerAdminId: fixture.userId,
    },
  });

  createdAppointmentIds.push(appointment.id);

  return {
    fixture,
    appointment,
  };
}

async function createNotification(
  appointmentId: string,
  suffix: string,
  status: "PENDING" | "PROCESSING",
  providerRequestStartedAt: Date | null = null,
) {
  const notification = await prisma.notificationOutbox.create({
    data: {
      type: "APPOINTMENT_REMINDER",
      channel: "EMAIL",
      status,
      appointmentId,
      recipientName: "Test Patient",
      recipientEmail: "patient@example.com",
      templateKey: "appointment-reminder",
      payload: {
        subject: "Appointment reminder",
        html: "<p>Your appointment is approaching.</p>",
      },
      idempotencyKey: `${testPrefix}-${suffix}`,
      scheduledAt: new Date(Date.now() - 60_000),
      ...(status === "PROCESSING"
        ? {
            processingStartedAt: new Date(),
            processingToken: randomUUID(),
            providerRequestStartedAt,
          }
        : {}),
    },
  });

  createdNotificationIds.push(notification.id);

  return notification;
}

async function createProcessingAttempt(outboxId: string) {
  return prisma.notificationAttempt.create({
    data: {
      outboxId,
      attemptNumber: 1,
      status: "PROCESSING",
    },
  });
}

describe("Appointment cancellation integration", () => {
  beforeEach(() => {
    mockGetAdminSession.mockReset();
    mockHasAdminPermission.mockReset();
    mockRevalidatePath.mockReset();
    mockSendEmail.mockReset();

    mockHasAdminPermission.mockResolvedValue(true);
  });

  afterAll(async () => {
    await prisma.$transaction(
      async (tx) => {
        if (createdNotificationIds.length > 0) {
          await tx.notificationAttempt.deleteMany({
            where: {
              outboxId: { in: createdNotificationIds },
            },
          });

          await tx.notificationOutbox.deleteMany({
            where: {
              id: { in: createdNotificationIds },
            },
          });
        }

        if (createdAppointmentIds.length > 0) {
          await tx.appointmentStatusHistory.deleteMany({
            where: {
              appointmentId: { in: createdAppointmentIds },
            },
          });

          await tx.auditLog.deleteMany({
            where: {
              entityType: "Appointment",
              entityId: { in: createdAppointmentIds },
            },
          });

          await tx.appointment.deleteMany({
            where: {
              id: { in: createdAppointmentIds },
            },
          });
        }
      },
      {
        maxWait: 10_000,
        timeout: 30_000,
      },
    );

    for (const fixture of fixtures) {
      await cleanupAppointmentAvailabilityFixture(fixture);
    }
  }, 60_000);

  it("cancels pending appointment notifications", async () => {
    const { fixture, appointment } = await createTestAppointment();

    const notification = await createNotification(
      appointment.id,
      "pending",
      "PENDING",
    );

    const result = await cancelAppointment({
      appointmentId: appointment.id,
      cancellationReason: "PATIENT_REQUEST",
    });

    expect(result).toMatchObject({
      success: true,
      appointmentId: appointment.id,
    });

    const updatedAppointment = await prisma.appointment.findUnique({
      where: { id: appointment.id },
    });

    expect(updatedAppointment?.status).toBe("CANCELLED");
    expect(updatedAppointment?.cancellationReason).toBe("PATIENT_REQUEST");

    const updatedNotification = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updatedNotification).toMatchObject({
      status: "CANCELLED",
      processingStartedAt: null,
      processingToken: null,
      providerRequestStartedAt: null,
    });

    expect(updatedNotification?.cancelledAt).toBeInstanceOf(Date);

    const history = await prisma.appointmentStatusHistory.findMany({
      where: { appointmentId: appointment.id },
    });

    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({
      previousStatus: "REQUESTED",
      newStatus: "CANCELLED",
      changedById: fixture.userId,
      reason: "PATIENT_REQUEST",
    });

    const auditLog = await prisma.auditLog.findFirst({
      where: {
        entityType: "Appointment",
        entityId: appointment.id,
        action: "APPOINTMENT_CANCELLED",
      },
    });

    expect(auditLog).not.toBeNull();
    expect(auditLog?.actorUserId).toBe(fixture.userId);
    expect(auditLog?.newValues).toMatchObject({
      status: "CANCELLED",
      cancelledNotificationCount: 1,
    });
  });

  it("cancels a processing notification when provider submission has not started", async () => {
    const { appointment } = await createTestAppointment();

    const notification = await createNotification(
      appointment.id,
      "processing-not-started",
      "PROCESSING",
    );

    const attempt = await createProcessingAttempt(notification.id);

    const result = await cancelAppointment({
      appointmentId: appointment.id,
      cancellationReason: "PATIENT_REQUEST",
    });

    expect(result.success).toBe(true);

    const updatedNotification = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updatedNotification).toMatchObject({
      status: "CANCELLED",
      processingStartedAt: null,
      processingToken: null,
      providerRequestStartedAt: null,
    });

    expect(updatedNotification?.cancelledAt).toBeInstanceOf(Date);

    const updatedAttempt = await prisma.notificationAttempt.findUnique({
      where: { id: attempt.id },
    });

    expect(updatedAttempt).toMatchObject({
      status: "CANCELLED",
      errorMessage: "Notification was cancelled before provider submission.",
    });

    expect(updatedAttempt?.completedAt).toBeInstanceOf(Date);
  });

  it("leaves a processing notification untouched when provider submission has started", async () => {
    const { appointment } = await createTestAppointment();

    const providerRequestStartedAt = new Date();

    const notification = await createNotification(
      appointment.id,
      "provider-started",
      "PROCESSING",
      providerRequestStartedAt,
    );

    const attempt = await createProcessingAttempt(notification.id);

    const result = await cancelAppointment({
      appointmentId: appointment.id,
      cancellationReason: "PATIENT_REQUEST",
    });

    expect(result.success).toBe(true);

    const updatedAppointment = await prisma.appointment.findUnique({
      where: { id: appointment.id },
    });

    expect(updatedAppointment?.status).toBe("CANCELLED");

    const updatedNotification = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updatedNotification).toMatchObject({
      status: "PROCESSING",
      processingToken: notification.processingToken,
      processingStartedAt: notification.processingStartedAt,
      providerRequestStartedAt,
      cancelledAt: null,
    });

    const updatedAttempt = await prisma.notificationAttempt.findUnique({
      where: { id: attempt.id },
    });

    expect(updatedAttempt).toMatchObject({
      status: "PROCESSING",
      completedAt: null,
    });
  });

  it("completes an in-flight email successfully when the appointment is cancelled during provider submission", async () => {
    const { appointment } = await createTestAppointment();

    const notification = await createNotification(
      appointment.id,
      "cancel-during-provider-request",
      "PENDING",
    );

    let cancellationResult:
      | Awaited<ReturnType<typeof cancelAppointment>>
      | undefined;

    // Simulate the administrator cancelling the appointment while
    // the worker is awaiting the provider response.
    mockSendEmail.mockImplementation(async () => {
      cancellationResult = await cancelAppointment({
        appointmentId: appointment.id,
        cancellationReason: "PATIENT_REQUEST",
      });

      return {
        success: true,
        messageId: "resend-in-flight-test-123",
      };
    });

    const result = await processNextEmailNotification();

    expect(cancellationResult).toMatchObject({
      success: true,
      appointmentId: appointment.id,
    });

    expect(result).toEqual({
      status: "SENT",
      notificationId: notification.id,
    });

    expect(mockSendEmail).toHaveBeenCalledTimes(1);

    const updatedAppointment = await prisma.appointment.findUnique({
      where: { id: appointment.id },
    });

    expect(updatedAppointment?.status).toBe("CANCELLED");

    const updatedNotification = await prisma.notificationOutbox.findUnique({
      where: { id: notification.id },
    });

    expect(updatedNotification).toMatchObject({
      status: "SENT",
      lastError: null,
      processingToken: null,
      processingStartedAt: null,
    });

    expect(updatedNotification?.providerRequestStartedAt).toBeInstanceOf(Date);
    expect(updatedNotification?.sentAt).toBeInstanceOf(Date);

    const attempts = await prisma.notificationAttempt.findMany({
      where: { outboxId: notification.id },
    });

    expect(attempts).toHaveLength(1);

    expect(attempts[0]).toMatchObject({
      attemptNumber: 1,
      status: "SENT",
      providerMessageId: "resend-in-flight-test-123",
    });

    expect(attempts[0].completedAt).toBeInstanceOf(Date);
  });
});
