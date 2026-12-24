import { createHash, randomUUID } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/db/prisma";
import {
  cleanupAppointmentAvailabilityFixture,
  createAppointmentAvailabilityFixture,
} from "../../appointments/fixtures/appointment-availability";
import { decryptNotificationPayload } from "@/lib/notifications/secure-payload";

const { mockGetAdminSession, mockHasAdminPermission, mockRevalidatePath } =
  vi.hoisted(() => ({
    mockGetAdminSession: vi.fn(),
    mockHasAdminPermission: vi.fn(),
    mockRevalidatePath: vi.fn(),
  }));

vi.mock("@/lib/auth/session", () => ({
  getAdminSession: mockGetAdminSession,
  hasAdminPermission: mockHasAdminPermission,
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
}));

import { createAppointmentProposal } from "@/app/admin/(portal)/appointments/actions/create-appointment-proposal";

const fixtures: Awaited<
  ReturnType<typeof createAppointmentAvailabilityFixture>
>[] = [];

const createdAppointmentIds: string[] = [];

async function createTestAppointment(
  fixture: Awaited<ReturnType<typeof createAppointmentAvailabilityFixture>>,
  overrides: {
    status?: "REQUESTED" | "UNDER_REVIEW";
    contactEmail?: string | null;
    patientEmail?: string | null;
    professionalId?: string | null;
  } = {},
) {
  const appointment = await prisma.appointment.create({
    data: {
      source: "ADMIN",
      status: overrides.status ?? "UNDER_REVIEW",
      patientName: "Test Patient",
      patientEmail:
        overrides.patientEmail === undefined
          ? "patient@example.com"
          : overrides.patientEmail,
      patientPhone: "+2348000000000",
      contactName: "Test Patient",
      contactEmail:
        overrides.contactEmail === undefined
          ? "patient@example.com"
          : overrides.contactEmail,
      contactPhone: "+2348000000000",
      serviceId: fixture.serviceId,
      professionalId:
        overrides.professionalId === undefined
          ? fixture.professionalId
          : overrides.professionalId,
      locationId: fixture.locationId,
      mode: fixture.mode,
      appointmentModeSnapshot: fixture.mode,
      serviceNameSnapshot: "Test Service",
      serviceDurationMinutesSnapshot: 60,
      createdById: fixture.userId,
      ownerAdminId: fixture.userId,
    },
  });

  createdAppointmentIds.push(appointment.id);

  return appointment;
}

async function createTestFixture() {
  const fixture = await createAppointmentAvailabilityFixture();

  fixtures.push(fixture);

  mockGetAdminSession.mockResolvedValue({
    user: {
      id: fixture.userId,
      role: "admin",
    },
  });

  mockHasAdminPermission.mockResolvedValue(true);

  return fixture;
}

async function createProposal(appointmentId: string, startAt: Date) {
  return createAppointmentProposal(appointmentId, startAt.toISOString());
}

describe("Create appointment proposal integration", () => {
  beforeEach(() => {
    mockGetAdminSession.mockReset();
    mockHasAdminPermission.mockReset();
    mockRevalidatePath.mockReset();

    mockHasAdminPermission.mockResolvedValue(true);
  });

  afterAll(async () => {
    await prisma.$transaction(
      async (tx) => {
        if (createdAppointmentIds.length === 0) {
          return;
        }

        const proposals = await tx.appointmentProposal.findMany({
          where: {
            appointmentId: {
              in: createdAppointmentIds,
            },
          },
          select: {
            id: true,
          },
        });

        const proposalIds = proposals.map((proposal) => proposal.id);

        if (proposalIds.length > 0) {
          await tx.appointmentResponseToken.deleteMany({
            where: {
              proposalId: {
                in: proposalIds,
              },
            },
          });
        }

        await tx.notificationAttempt.deleteMany({
          where: {
            outbox: {
              appointmentId: {
                in: createdAppointmentIds,
              },
            },
          },
        });

        await tx.notificationOutbox.deleteMany({
          where: {
            appointmentId: {
              in: createdAppointmentIds,
            },
          },
        });

        await tx.appointmentReservation.deleteMany({
          where: {
            appointmentId: {
              in: createdAppointmentIds,
            },
          },
        });

        if (proposalIds.length > 0) {
          await tx.appointmentProposal.deleteMany({
            where: {
              id: {
                in: proposalIds,
              },
            },
          });
        }

        await tx.appointmentStatusHistory.deleteMany({
          where: {
            appointmentId: {
              in: createdAppointmentIds,
            },
          },
        });

        await tx.auditLog.deleteMany({
          where: {
            entityType: "Appointment",
            entityId: {
              in: createdAppointmentIds,
            },
          },
        });

        await tx.appointment.deleteMany({
          where: {
            id: {
              in: createdAppointmentIds,
            },
          },
        });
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

  it("creates a proposal, temporary reservation and encrypted notification", async () => {
    const fixture = await createTestFixture();
    const appointment = await createTestAppointment(fixture);

    const beforeCreation = Date.now();

    const result = await createProposal(appointment.id, fixture.startAt);

    const afterCreation = Date.now();

    expect(result).toMatchObject({
      success: true,
      appointmentId: appointment.id,
    });

    expect(result.proposalId).toBeDefined();

    const updatedAppointment = await prisma.appointment.findUnique({
      where: {
        id: appointment.id,
      },
    });

    expect(updatedAppointment?.status).toBe("PROPOSAL_SENT");

    const proposal = await prisma.appointmentProposal.findUnique({
      where: {
        id: result.proposalId,
      },
    });

    expect(proposal).toMatchObject({
      appointmentId: appointment.id,
      professionalId: fixture.professionalId,
      mode: fixture.mode,
      status: "AWAITING_RESPONSE",
      durationMinutes: 60,
      bufferMinutes: 15,
      serviceNameSnapshot: expect.stringMatching(/^Test Service /),
      professionalNameSnapshot: "Test Professional",
    });
    
    expect(proposal?.startAt).toEqual(fixture.startAt);
    
    const expectedEndAt = new Date(fixture.startAt.getTime() + 60 * 60_000);
    
    expect(proposal?.endAt).toEqual(expectedEndAt);
    
    // The patient response window is 48 hours.
    const responseWindow = proposal!.expiresAt!.getTime();
    
    expect(responseWindow).toBeGreaterThanOrEqual(
      beforeCreation + 48 * 60 * 60_000,
    );
    
    expect(responseWindow).toBeLessThanOrEqual(
      afterCreation + 48 * 60 * 60_000,
    );
    
    // The temporary reservation hold lasts 60 minutes.
    const reservation = await prisma.appointmentReservation.findFirst({
      where: {
        proposalId: result.proposalId,
      },
    });
    
    expect(reservation).toMatchObject({
      appointmentId: appointment.id,
      proposalId: result.proposalId,
      professionalId: fixture.professionalId,
      status: "HELD",
    });
    
    expect(reservation?.startAt).toEqual(fixture.startAt);
    expect(reservation?.endAt).toEqual(expectedEndAt);
    expect(reservation?.reservedStartAt).toEqual(fixture.startAt);

    expect(reservation?.reservedEndAt).toEqual(
      new Date(expectedEndAt.getTime() + 15 * 60_000),
    );

    const reservationExpiry = reservation!.expiresAt!.getTime();

    expect(reservationExpiry).toBeGreaterThanOrEqual(
      beforeCreation + 60 * 60_000,
    );

    expect(reservationExpiry).toBeLessThanOrEqual(afterCreation + 60 * 60_000);

    const responseTokens = await prisma.appointmentResponseToken.findMany({
      where: {
        proposalId: result.proposalId,
      },
    });

    expect(responseTokens).toHaveLength(1);

    const responseToken = responseTokens[0];

    expect(responseToken.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(responseToken.expiresAt).toEqual(proposal?.expiresAt);
    expect(responseToken.usedAt).toBeNull();
    expect(responseToken.revokedAt).toBeNull();

    // Verify the encrypted notification was created.
    const notification = await prisma.notificationOutbox.findFirst({
      where: {
        appointmentId: appointment.id,
        type: "APPOINTMENT_PROPOSAL",
      },
    });

    expect(notification).not.toBeNull();

    expect(notification).toMatchObject({
      status: "PENDING",
      channel: "EMAIL",
      recipientEmail: "patient@example.com",
      templateKey: "appointment-proposal",
    });

    const encryptedPayload = notification!.payload as Record<string, unknown>;

    expect(encryptedPayload.__encrypted).toBe("aes-256-gcm-v1");

    // Decrypt using the real production decryption function.
    const decryptedPayload = decryptNotificationPayload(
      notification!.payload,
    ) as {
      subject: string;
      html: string;
      text: string;
    };

    expect(decryptedPayload.subject).toBe("Your ZAHI appointment proposal");

    expect(decryptedPayload.html).toContain("Appointment proposal");
    expect(decryptedPayload.text).toContain("Appointment proposal");

    // Extract the patient's response token from the email link.
    const linkMatch = decryptedPayload.html.match(
      /href="([^"]*\/appointments\/respond\?token=([^"&]+)[^"]*)"/,
    );

    expect(linkMatch).not.toBeNull();

    const rawToken = linkMatch![2];

    expect(rawToken).toBeTruthy();

    // Verify that the raw token matches the stored SHA-256 hash.
    const calculatedHash = createHash("sha256").update(rawToken).digest("hex");

    expect(calculatedHash).toBe(responseToken.tokenHash);

    // Neither the encrypted database payload nor the stored token record
    // should contain the raw response token.
    expect(JSON.stringify(notification!.payload)).not.toContain(rawToken);
    expect(responseToken.tokenHash).not.toBe(rawToken);

    // Verify appointment history and audit records.
    const history = await prisma.appointmentStatusHistory.findMany({
      where: {
        appointmentId: appointment.id,
      },
    });

    expect(history).toHaveLength(1);

    expect(history[0]).toMatchObject({
      previousStatus: "UNDER_REVIEW",
      newStatus: "PROPOSAL_SENT",
      changedById: fixture.userId,
    });

    const auditLog = await prisma.auditLog.findFirst({
      where: {
        entityType: "Appointment",
        entityId: appointment.id,
        action: "APPOINTMENT_PROPOSAL_CREATED",
      },
    });

    expect(auditLog).not.toBeNull();
    expect(auditLog?.actorUserId).toBe(fixture.userId);

    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/appointments");

    expect(mockRevalidatePath).toHaveBeenCalledWith(
      `/admin/appointments/${appointment.id}`,
    );

    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/dashboard");
  });

  it("rejects a second proposal for an appointment that already has a proposal", async () => {
    const fixture = await createTestFixture();
    const appointment = await createTestAppointment(fixture);

    const firstResult = await createProposal(appointment.id, fixture.startAt);

    expect(firstResult.success).toBe(true);

    const secondResult = await createProposal(appointment.id, fixture.startAt);

    expect(secondResult.success).toBe(false);

    expect(secondResult.message).toBe(
      "This appointment is no longer available for proposal creation. Please refresh and try again.",
    );

    const proposals = await prisma.appointmentProposal.findMany({
      where: {
        appointmentId: appointment.id,
      },
    });

    expect(proposals).toHaveLength(1);

    const reservations = await prisma.appointmentReservation.findMany({
      where: {
        appointmentId: appointment.id,
      },
    });

    expect(reservations).toHaveLength(1);

    const notifications = await prisma.notificationOutbox.findMany({
      where: {
        appointmentId: appointment.id,
        type: "APPOINTMENT_PROPOSAL",
      },
    });

    expect(notifications).toHaveLength(1);
  });

  it("rejects a proposal when the requested slot is already reserved", async () => {
    const fixture = await createTestFixture();

    const appointment = await createTestAppointment(fixture);
    const blockingAppointment = await createTestAppointment(fixture);

    const blockingReservation = await prisma.appointmentReservation.create({
      data: {
        appointmentId: blockingAppointment.id,
        professionalId: fixture.professionalId,
        startAt: fixture.startAt,
        endAt: fixture.endAt,
        reservedStartAt: fixture.startAt,
        reservedEndAt: new Date(fixture.endAt.getTime() + 15 * 60_000),
        status: "HELD",
        expiresAt: new Date(Date.now() + 60 * 60_000),
      },
    });

    expect(blockingReservation.status).toBe("HELD");

    const result = await createProposal(appointment.id, fixture.startAt);

    expect(result.success).toBe(false);

    const updatedAppointment = await prisma.appointment.findUnique({
      where: {
        id: appointment.id,
      },
    });

    expect(updatedAppointment?.status).toBe("UNDER_REVIEW");

    const proposals = await prisma.appointmentProposal.findMany({
      where: {
        appointmentId: appointment.id,
      },
    });

    expect(proposals).toHaveLength(0);

    const reservations = await prisma.appointmentReservation.findMany({
      where: {
        appointmentId: appointment.id,
      },
    });

    expect(reservations).toHaveLength(0);

    const notifications = await prisma.notificationOutbox.findMany({
      where: {
        appointmentId: appointment.id,
      },
    });

    expect(notifications).toHaveLength(0);
  });

  it("rejects proposal creation when the appointment is not UNDER_REVIEW", async () => {
    const fixture = await createTestFixture();

    const appointment = await createTestAppointment(fixture, {
      status: "REQUESTED",
    });

    const result = await createProposal(appointment.id, fixture.startAt);

    expect(result).toMatchObject({
      success: false,
      message:
        "This appointment is no longer available for proposal creation. Please refresh and try again.",
    });

    expect(
      await prisma.appointmentProposal.count({
        where: {
          appointmentId: appointment.id,
        },
      }),
    ).toBe(0);

    expect(
      await prisma.notificationOutbox.count({
        where: {
          appointmentId: appointment.id,
        },
      }),
    ).toBe(0);
  });

  it("rejects proposal creation when the appointment has no contact email", async () => {
    const fixture = await createTestFixture();

    const appointment = await createTestAppointment(fixture, {
      contactEmail: null,
      patientEmail: null,
    });

    const result = await createProposal(appointment.id, fixture.startAt);

    expect(result).toMatchObject({
      success: false,
      message:
        "A valid patient or designated contact email address is required to send the proposal.",
    });

    const updatedAppointment = await prisma.appointment.findUnique({
      where: {
        id: appointment.id,
      },
    });

    expect(updatedAppointment?.status).toBe("UNDER_REVIEW");

    expect(
      await prisma.appointmentProposal.count({
        where: {
          appointmentId: appointment.id,
        },
      }),
    ).toBe(0);

    expect(
      await prisma.appointmentReservation.count({
        where: {
          appointmentId: appointment.id,
        },
      }),
    ).toBe(0);

    expect(
      await prisma.notificationOutbox.count({
        where: {
          appointmentId: appointment.id,
        },
      }),
    ).toBe(0);
  });

  it("rejects an invalid proposed date before creating database records", async () => {
    const fixture = await createTestFixture();
    const appointment = await createTestAppointment(fixture);

    const result = await createAppointmentProposal(
      appointment.id,
      "invalid-date",
    );

    expect(result).toMatchObject({
      success: false,
      message: "The proposed appointment date and time are invalid.",
    });

    expect(
      await prisma.appointmentProposal.count({
        where: {
          appointmentId: appointment.id,
        },
      }),
    ).toBe(0);

    expect(
      await prisma.notificationOutbox.count({
        where: {
          appointmentId: appointment.id,
        },
      }),
    ).toBe(0);
  });

  it("rejects an appointment that does not exist", async () => {
    const fixture = await createTestFixture();

    const result = await createProposal(
      `missing-appointment-${randomUUID()}`,
      fixture.startAt,
    );

    expect(result).toMatchObject({
      success: false,
      message: "The appointment could not be found.",
    });
  });

  it("rejects unauthenticated users", async () => {
    mockGetAdminSession.mockResolvedValue(null);

    const result = await createAppointmentProposal(
      "test-appointment",
      new Date(Date.now() + 24 * 60 * 60_000).toISOString(),
    );

    expect(result).toMatchObject({
      success: false,
      message: "You must be logged in to create an appointment proposal.",
    });

    expect(mockHasAdminPermission).not.toHaveBeenCalled();
  });

  it("rejects administrators without appointment update permission", async () => {
    const fixture = await createTestFixture();

    mockHasAdminPermission.mockResolvedValue(false);

    const result = await createAppointmentProposal(
      "test-appointment",
      fixture.startAt.toISOString(),
    );

    expect(result).toMatchObject({
      success: false,
      message: "You are not authorised to create appointment proposals.",
    });

    expect(mockHasAdminPermission).toHaveBeenCalledWith({
      appointments: ["update"],
    });
  });
});
