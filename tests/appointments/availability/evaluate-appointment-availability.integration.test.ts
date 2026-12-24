import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db/prisma";
import { AppointmentMode, DayOfWeek } from "@/generated/prisma/client";
import { getLagosDateTime } from "@/app/admin/(portal)/appointments/lib/appointment-availability-utils";
import { evaluateAppointmentAvailability } from "@/app/admin/(portal)/appointments/lib/evaluate-appointment-availability";

import {
  cleanupAppointmentAvailabilityFixture,
  createAppointmentAvailabilityFixture,
} from "../fixtures/appointment-availability";

describe("Appointment availability integration", () => {
  let fixture: Awaited<ReturnType<typeof createAppointmentAvailabilityFixture>>;

  beforeAll(async () => {
    fixture = await createAppointmentAvailabilityFixture();
  }, 30_000);

  afterAll(async () => {
    if (fixture) {
      // Remove reservation-test records left behind by an interrupted or timed-out
      // previous run before deleting the fixture service they reference.
      // This suite must run against the isolated .env.test database.
      await prisma.$transaction(async (tx) => {
        const testAppointments = await tx.appointment.findMany({
          where: {
            patientName: "Reservation Test Patient",
            patientPhone: "+2348000000000",
          },
          select: { id: true },
        });

        const appointmentIds = testAppointments.map(
          (appointment) => appointment.id,
        );

        if (appointmentIds.length > 0) {
          await tx.appointmentReservation.deleteMany({
            where: { appointmentId: { in: appointmentIds } },
          });

          await tx.appointment.deleteMany({
            where: { id: { in: appointmentIds } },
          });
        }
      });

      await cleanupAppointmentAvailabilityFixture(fixture);
    }
  }, 30_000);

  // A valid appointment should pass all availability checks.
  it("returns available for a valid appointment", async () => {
    const result = await evaluateAppointmentAvailability({
      professionalId: fixture.professionalId,
      serviceId: fixture.serviceId,
      locationId: fixture.locationId,
      mode: fixture.mode,
      startAt: fixture.startAt,
      endAt: fixture.endAt,
    });

    expect(result).toEqual({
      available: true,
    });
  });

  // An appointment ending before it starts must be rejected.
  it("rejects an appointment whose end time is before its start time", async () => {
    const result = await evaluateAppointmentAvailability({
      professionalId: fixture.professionalId,
      serviceId: fixture.serviceId,
      locationId: fixture.locationId,
      mode: fixture.mode,
      startAt: fixture.endAt,
      endAt: fixture.startAt,
    });

    expect(result).toMatchObject({
      available: false,
      reason: "INVALID_APPOINTMENT_TIME",
    });
  });

  // The appointment duration must match the service's configured duration.
  it("rejects an appointment with an incorrect service duration", async () => {
    const result = await evaluateAppointmentAvailability({
      professionalId: fixture.professionalId,
      serviceId: fixture.serviceId,
      locationId: fixture.locationId,
      mode: fixture.mode,
      startAt: fixture.startAt,
      endAt: new Date(fixture.startAt.getTime() + 45 * 60 * 1000),
    });

    expect(result).toMatchObject({
      available: false,
      reason: "INVALID_APPOINTMENT_TIME",
    });
  });

  // A professional ID that does not exist should be rejected.
  it("rejects an appointment when the professional does not exist", async () => {
    const result = await evaluateAppointmentAvailability({
      professionalId: "non-existent-professional-id",
      serviceId: fixture.serviceId,
      locationId: fixture.locationId,
      mode: fixture.mode,
      startAt: fixture.startAt,
      endAt: fixture.endAt,
    });

    expect(result).toMatchObject({
      available: false,
      reason: "PROFESSIONAL_NOT_FOUND",
    });
  });

  // A professional whose profile has not been approved cannot receive appointments.
  it("rejects an appointment when the professional profile is not approved", async () => {
    // Temporarily change the professional's profile status.
    await prisma.healthcareProfessional.update({
      where: { id: fixture.professionalId },
      data: { profileStatus: "PENDING" },
    });

    try {
      const result = await evaluateAppointmentAvailability({
        professionalId: fixture.professionalId,
        serviceId: fixture.serviceId,
        locationId: fixture.locationId,
        mode: fixture.mode,
        startAt: fixture.startAt,
        endAt: fixture.endAt,
      });

      expect(result).toMatchObject({
        available: false,
        reason: "PROFESSIONAL_INACTIVE",
      });
    } finally {
      // Restore the approved status for subsequent tests.
      await prisma.healthcareProfessional.update({
        where: { id: fixture.professionalId },
        data: { profileStatus: "APPROVED" },
      });
    }
  });

  // An approved professional must also be operationally active.
  it("rejects an appointment when the professional is operationally inactive", async () => {
    // Temporarily deactivate the professional.
    await prisma.healthcareProfessional.update({
      where: { id: fixture.professionalId },
      data: { operationalStatus: "INACTIVE" },
    });

    try {
      const result = await evaluateAppointmentAvailability({
        professionalId: fixture.professionalId,
        serviceId: fixture.serviceId,
        locationId: fixture.locationId,
        mode: fixture.mode,
        startAt: fixture.startAt,
        endAt: fixture.endAt,
      });

      expect(result).toMatchObject({
        available: false,
        reason: "PROFESSIONAL_INACTIVE",
      });
    } finally {
      // Restore the active status for subsequent tests.
      await prisma.healthcareProfessional.update({
        where: { id: fixture.professionalId },
        data: { operationalStatus: "ACTIVE" },
      });
    }
  });

  // A service ID that does not exist should be rejected.
  it("rejects an appointment when the service does not exist", async () => {
    const result = await evaluateAppointmentAvailability({
      professionalId: fixture.professionalId,
      serviceId: "non-existent-service-id",
      locationId: fixture.locationId,
      mode: fixture.mode,
      startAt: fixture.startAt,
      endAt: fixture.endAt,
    });

    expect(result).toMatchObject({
      available: false,
      reason: "SERVICE_NOT_FOUND",
    });
  });

  // An inactive service must not be used for new appointments.
  it("rejects an appointment when the service is inactive", async () => {
    // Temporarily deactivate the service.
    await prisma.healthcareService.update({
      where: { id: fixture.serviceId },
      data: { isActive: false },
    });

    try {
      const result = await evaluateAppointmentAvailability({
        professionalId: fixture.professionalId,
        serviceId: fixture.serviceId,
        locationId: fixture.locationId,
        mode: fixture.mode,
        startAt: fixture.startAt,
        endAt: fixture.endAt,
      });

      expect(result).toMatchObject({
        available: false,
        reason: "SERVICE_INELIGIBLE",
      });
    } finally {
      // Restore the active status for subsequent tests.
      await prisma.healthcareService.update({
        where: { id: fixture.serviceId },
        data: { isActive: true },
      });
    }
  });

  // A service awaiting approval must not be used for new appointments.
  it("rejects an appointment when the service is not approved", async () => {
    // Temporarily change the service's eligibility status.
    await prisma.healthcareService.update({
      where: { id: fixture.serviceId },
      data: { eligibilityStatus: "PENDING_REVIEW" },
    });

    try {
      const result = await evaluateAppointmentAvailability({
        professionalId: fixture.professionalId,
        serviceId: fixture.serviceId,
        locationId: fixture.locationId,
        mode: fixture.mode,
        startAt: fixture.startAt,
        endAt: fixture.endAt,
      });

      expect(result).toMatchObject({
        available: false,
        reason: "SERVICE_INELIGIBLE",
      });
    } finally {
      // Restore the approved status for subsequent tests.
      await prisma.healthcareService.update({
        where: { id: fixture.serviceId },
        data: { eligibilityStatus: "APPROVED" },
      });
    }
  });

  // A professional without an assignment to the selected service cannot be used.
  it("rejects an appointment when the professional is not assigned to the service", async () => {
    // Create a valid professional who has no service assignment.
    const professional = await prisma.healthcareProfessional.create({
      data: {
        firstName: "Unassigned",
        lastName: "Professional",
        jobTitle: "Healthcare Professional",
        profileStatus: "APPROVED",
        operationalStatus: "ACTIVE",
      },
    });

    try {
      const result = await evaluateAppointmentAvailability({
        professionalId: professional.id,
        serviceId: fixture.serviceId,
        locationId: fixture.locationId,
        mode: fixture.mode,
        startAt: fixture.startAt,
        endAt: fixture.endAt,
      });

      expect(result).toMatchObject({
        available: false,
        reason: "PROFESSIONAL_NOT_ASSIGNED",
      });
    } finally {
      // Remove the temporary professional after the test.
      await prisma.healthcareProfessional.delete({
        where: { id: professional.id },
      });
    }
  });

  // An inactive professional-service assignment cannot be used.
  it("rejects an appointment when the professional's service assignment is inactive", async () => {
    // Temporarily deactivate the existing assignment.
    await prisma.professionalService.update({
      where: { id: fixture.assignmentId },
      data: { isActive: false },
    });

    try {
      const result = await evaluateAppointmentAvailability({
        professionalId: fixture.professionalId,
        serviceId: fixture.serviceId,
        locationId: fixture.locationId,
        mode: fixture.mode,
        startAt: fixture.startAt,
        endAt: fixture.endAt,
      });

      expect(result).toMatchObject({
        available: false,
        reason: "PROFESSIONAL_NOT_ASSIGNED",
      });
    } finally {
      // Restore the active assignment for subsequent tests.
      await prisma.professionalService.update({
        where: { id: fixture.assignmentId },
        data: { isActive: true },
      });
    }
  });

  // The requested mode must be supported by the healthcare service.
  it("rejects an appointment when the service does not support the requested mode", async () => {
    const result = await evaluateAppointmentAvailability({
      professionalId: fixture.professionalId,
      serviceId: fixture.serviceId,
      locationId: fixture.locationId,
      mode: AppointmentMode.IN_PERSON,
      startAt: fixture.startAt,
      endAt: fixture.endAt,
    });

    expect(result).toMatchObject({
      available: false,
      reason: "MODE_NOT_SUPPORTED",
    });
  });

  // Even if the service supports a mode, the professional's assignment must support it too.
  it("rejects an appointment when the professional assignment does not support the requested mode", async () => {
    // Temporarily allow HOME_VISIT on the service only.
    // The professional's assignment will still support VIRTUAL only.
    await prisma.serviceAppointmentMode.create({
      data: {
        serviceId: fixture.serviceId,
        mode: AppointmentMode.HOME_VISIT,
      },
    });

    try {
      const result = await evaluateAppointmentAvailability({
        professionalId: fixture.professionalId,
        serviceId: fixture.serviceId,
        locationId: fixture.locationId,
        mode: AppointmentMode.HOME_VISIT,
        startAt: fixture.startAt,
        endAt: fixture.endAt,
      });

      expect(result).toMatchObject({
        available: false,
        reason: "MODE_NOT_SUPPORTED",
      });
    } finally {
      // Remove the temporary service mode so the fixture returns to its original state.
      await prisma.serviceAppointmentMode.deleteMany({
        where: {
          serviceId: fixture.serviceId,
          mode: AppointmentMode.HOME_VISIT,
        },
      });
    }
  });

  // Location validation requires IN_PERSON to be supported by both the service and assignment.
  describe("location validation", () => {
    beforeAll(async () => {
      // Temporarily enable IN_PERSON on the service and its professional assignment.
      // This allows these tests to reach the evaluator's location validation checks.
      await prisma.serviceAppointmentMode.create({
        data: {
          serviceId: fixture.serviceId,
          mode: AppointmentMode.IN_PERSON,
        },
      });

      await prisma.professionalServiceMode.create({
        data: {
          professionalServiceId: fixture.assignmentId,
          mode: AppointmentMode.IN_PERSON,
        },
      });
    });

    afterAll(async () => {
      // Remove the temporary modes and restore the fixture's original VIRTUAL-only setup.
      await prisma.professionalServiceMode.deleteMany({
        where: {
          professionalServiceId: fixture.assignmentId,
          mode: AppointmentMode.IN_PERSON,
        },
      });

      await prisma.serviceAppointmentMode.deleteMany({
        where: {
          serviceId: fixture.serviceId,
          mode: AppointmentMode.IN_PERSON,
        },
      });
    });

    // IN_PERSON appointments must always specify a healthcare location.
    it("rejects an IN_PERSON appointment when no location is provided", async () => {
      const result = await evaluateAppointmentAvailability({
        professionalId: fixture.professionalId,
        serviceId: fixture.serviceId,
        locationId: null,
        mode: AppointmentMode.IN_PERSON,
        startAt: fixture.startAt,
        endAt: fixture.endAt,
      });

      expect(result).toMatchObject({
        available: false,
        reason: "LOCATION_UNAVAILABLE",
      });
    });

    // An active location is not sufficient unless the professional is assigned to it.
    it("rejects an appointment when the professional is not assigned to the selected location", async () => {
      // Create an active location without assigning it to the professional.
      const location = await prisma.healthcareLocation.create({
        data: {
          name: `Test Location ${randomUUID()}`,
          slug: `test-location-${randomUUID()}`,
          addressLine1: "10 Test Street",
          city: "Abuja",
          state: "FCT",
          country: "Nigeria",
          isActive: true,
        },
      });

      try {
        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: location.id,
          mode: AppointmentMode.IN_PERSON,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "LOCATION_UNAVAILABLE",
        });
      } finally {
        // Delete the temporary location after the test.
        await prisma.healthcareLocation.delete({
          where: { id: location.id },
        });
      }
    });

    // An inactive professional-location assignment must not be used.
    it("rejects an appointment when the professional-location assignment is inactive", async () => {
      // Create an active location and an inactive assignment for the fixture professional.
      const location = await prisma.healthcareLocation.create({
        data: {
          name: `Test Location ${randomUUID()}`,
          slug: `test-location-${randomUUID()}`,
          addressLine1: "10 Test Street",
          city: "Abuja",
          state: "FCT",
          country: "Nigeria",
          isActive: true,
        },
      });

      const professionalLocation = await prisma.professionalLocation.create({
        data: {
          professionalId: fixture.professionalId,
          locationId: location.id,
          isActive: false,
        },
      });

      try {
        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: location.id,
          mode: AppointmentMode.IN_PERSON,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "LOCATION_UNAVAILABLE",
        });
      } finally {
        // Remove the assignment before deleting its referenced location.
        await prisma.professionalLocation.delete({
          where: { id: professionalLocation.id },
        });

        await prisma.healthcareLocation.delete({
          where: { id: location.id },
        });
      }
    });

    // A professional cannot use a location that has been deactivated.
    it("rejects an appointment when the selected healthcare location is inactive", async () => {
      // Create an inactive location with an active professional assignment.
      const location = await prisma.healthcareLocation.create({
        data: {
          name: `Test Location ${randomUUID()}`,
          slug: `test-location-${randomUUID()}`,
          addressLine1: "10 Test Street",
          city: "Abuja",
          state: "FCT",
          country: "Nigeria",
          isActive: false,
        },
      });

      const professionalLocation = await prisma.professionalLocation.create({
        data: {
          professionalId: fixture.professionalId,
          locationId: location.id,
          isActive: true,
        },
      });

      try {
        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: location.id,
          mode: AppointmentMode.IN_PERSON,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "LOCATION_UNAVAILABLE",
        });
      } finally {
        // Remove the assignment before deleting its referenced location.
        await prisma.professionalLocation.delete({
          where: { id: professionalLocation.id },
        });

        await prisma.healthcareLocation.delete({
          where: { id: location.id },
        });
      }
    });
  });

  // These tests verify regular weekly availability schedules and their effective dates.
  describe("regular availability validation", () => {
    // Retrieve the fixture schedule so each test can restore its original values.
    async function getFixtureSchedule() {
      return prisma.professionalAvailability.findFirstOrThrow({
        where: {
          professionalId: fixture.professionalId,
          mode: fixture.mode,
          professionalLocationId: null,
        },
      });
    }

    // PostgreSQL TIME values are represented using a UTC date with the required time.
    function makeScheduleTime(hours: number, minutes: number) {
      return new Date(Date.UTC(1970, 0, 1, hours, minutes));
    }

    // Effective dates are date-only values interpreted in the evaluator's Lagos calendar.
    function getAppointmentDate(offsetDays = 0) {
      const dateKey = getLagosDateTime(fixture.startAt).dateKey;
      const date = new Date(`${dateKey}T00:00:00.000Z`);
      date.setUTCDate(date.getUTCDate() + offsetDays);
      return date;
    }

    // The appointment must not begin before the configured availability window.
    it("rejects an appointment that starts before the availability window", async () => {
      const schedule = await getFixtureSchedule();

      try {
        // Move the schedule start to 10:01 Lagos time; the appointment starts at 10:00.
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: { startTime: makeScheduleTime(10, 1) },
        });

        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "NO_AVAILABILITY",
        });
      } finally {
        // Restore the original schedule start time.
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: { startTime: schedule.startTime },
        });
      }
    });

    // The appointment's buffer must also fit before the schedule ends.
    it("rejects an appointment whose required buffer extends beyond the availability window", async () => {
      const schedule = await getFixtureSchedule();

      try {
        // The appointment ends at 11:00 and its buffer ends at 11:15.
        // Ending the schedule at 11:14 must therefore be rejected.
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: { endTime: makeScheduleTime(11, 14) },
        });

        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "NO_AVAILABILITY",
        });
      } finally {
        // Restore the original schedule end time.
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: { endTime: schedule.endTime },
        });
      }
    });

    // The complete reserved interval may end exactly at the schedule boundary.
    it("allows an appointment when its complete reserved interval matches the schedule boundaries", async () => {
      const schedule = await getFixtureSchedule();

      try {
        // The appointment starts at 10:00 and its reserved interval ends at 11:15.
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: {
            startTime: makeScheduleTime(10, 0),
            endTime: makeScheduleTime(11, 15),
          },
        });

        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toEqual({ available: true });
      } finally {
        // Restore both original schedule boundaries.
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: {
            startTime: schedule.startTime,
            endTime: schedule.endTime,
          },
        });
      }
    });

    // A schedule configured for another weekday must not make this slot available.
    it("rejects an appointment when the schedule is configured for another weekday", async () => {
      const schedule = await getFixtureSchedule();

      try {
        const differentDay =
          schedule.dayOfWeek === DayOfWeek.MONDAY
            ? DayOfWeek.TUESDAY
            : DayOfWeek.MONDAY;

        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: { dayOfWeek: differentDay },
        });

        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "NO_AVAILABILITY",
        });
      } finally {
        // Restore the fixture's original weekday.
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: { dayOfWeek: schedule.dayOfWeek },
        });
      }
    });

    // The effective-from date is inclusive.
    it("allows an appointment on the effective-from date", async () => {
      const schedule = await getFixtureSchedule();

      try {
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: {
            effectiveFrom: getAppointmentDate(),
            effectiveUntil: null,
          },
        });

        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toEqual({ available: true });
      } finally {
        // Restore the original effective dates.
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: {
            effectiveFrom: schedule.effectiveFrom,
            effectiveUntil: schedule.effectiveUntil,
          },
        });
      }
    });

    // An appointment before the effective-from date must be rejected.
    it("rejects an appointment before the effective-from date", async () => {
      const schedule = await getFixtureSchedule();

      try {
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: {
            effectiveFrom: getAppointmentDate(1),
            effectiveUntil: null,
          },
        });

        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "NO_AVAILABILITY",
        });
      } finally {
        // Restore the original effective dates.
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: {
            effectiveFrom: schedule.effectiveFrom,
            effectiveUntil: schedule.effectiveUntil,
          },
        });
      }
    });

    // The effective-until date is inclusive.
    it("allows an appointment on the effective-until date", async () => {
      const schedule = await getFixtureSchedule();

      try {
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: {
            effectiveFrom: null,
            effectiveUntil: getAppointmentDate(),
          },
        });

        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toEqual({ available: true });
      } finally {
        // Restore the original effective dates.
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: {
            effectiveFrom: schedule.effectiveFrom,
            effectiveUntil: schedule.effectiveUntil,
          },
        });
      }
    });

    // An appointment after the effective-until date must be rejected.
    it("rejects an appointment after the effective-until date", async () => {
      const schedule = await getFixtureSchedule();

      try {
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: {
            effectiveFrom: null,
            effectiveUntil: getAppointmentDate(-1),
          },
        });

        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "NO_AVAILABILITY",
        });
      } finally {
        // Restore the original effective dates.
        await prisma.professionalAvailability.update({
          where: { id: schedule.id },
          data: {
            effectiveFrom: schedule.effectiveFrom,
            effectiveUntil: schedule.effectiveUntil,
          },
        });
      }
    });
  });

  // These tests verify that active availability exceptions block matching appointments.
  describe("availability exception validation", () => {
    let locationId: string | null = null;
    let professionalLocationId: string | null = null;

    beforeAll(async () => {
      // Create an active location for the location-scoped exception tests.
      const uniqueId = randomUUID();

      const location = await prisma.healthcareLocation.create({
        data: {
          name: `Exception Test Location ${uniqueId}`,
          slug: `exception-test-location-${uniqueId}`,
          addressLine1: "10 Test Street",
          city: "Abuja",
          state: "FCT",
          country: "Nigeria",
          isActive: true,
        },
      });

      locationId = location.id;

      // Assign the fixture professional to the temporary location.
      const assignment = await prisma.professionalLocation.create({
        data: {
          professionalId: fixture.professionalId,
          locationId: location.id,
          isActive: true,
        },
      });

      professionalLocationId = assignment.id;
    });

    afterAll(async () => {
      // Remove the professional-location assignment before deleting its location.
      await prisma.$transaction(async (tx) => {
        if (professionalLocationId) {
          await tx.professionalLocation.delete({
            where: { id: professionalLocationId },
          });
        }

        if (locationId) {
          await tx.healthcareLocation.delete({
            where: { id: locationId },
          });
        }
      });
    });

    // Create an exception using the fixture's appointment interval and real creator.
    async function createException(data: {
      professionalId: string | null;
      locationId: string | null;
      status?: "ACTIVE" | "CANCELLED";
    }) {
      return prisma.availabilityException.create({
        data: {
          professionalId: data.professionalId,
          locationId: data.locationId,
          type: "OTHER",
          status: data.status ?? "ACTIVE",
          startAt: fixture.startAt,
          endAt: fixture.endAt,
          isAllDay: false,
          createdById: fixture.userId,
        },
      });
    }

    // Remove each temporary exception after its test.
    async function cleanupException(exceptionId: string) {
      await prisma.availabilityException.delete({
        where: { id: exceptionId },
      });
    }

    // An active organisation-wide exception blocks every matching appointment.
    it("rejects an appointment during an active organisation-wide exception", async () => {
      const exception = await createException({
        professionalId: null,
        locationId: null,
      });

      try {
        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: null,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "AVAILABILITY_EXCEPTION",
        });
      } finally {
        // Remove the exception so it cannot affect other tests.
        await cleanupException(exception.id);
      }
    });

    // A location-wide exception blocks appointments at that location only.
    it("rejects an appointment during an active location-wide exception", async () => {
      const exception = await createException({
        professionalId: null,
        locationId,
      });

      try {
        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "AVAILABILITY_EXCEPTION",
        });

        // The same location-wide exception must not block an appointment without that location.
        const resultWithoutLocation = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: null,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(resultWithoutLocation).toEqual({
          available: true,
        });
      } finally {
        // Remove the exception so it cannot affect other tests.
        await cleanupException(exception.id);
      }
    });

    // A professional-wide exception blocks the professional at every location.
    it("rejects an appointment during an active professional-wide exception", async () => {
      const exception = await createException({
        professionalId: fixture.professionalId,
        locationId: null,
      });

      try {
        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: null,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "AVAILABILITY_EXCEPTION",
        });
      } finally {
        // Remove the exception so it cannot affect other tests.
        await cleanupException(exception.id);
      }
    });

    // A professional-and-location exception blocks only that specific combination.
    it("rejects an appointment during an active professional-and-location exception", async () => {
      const exception = await createException({
        professionalId: fixture.professionalId,
        locationId,
      });

      try {
        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "AVAILABILITY_EXCEPTION",
        });

        // The professional should remain available when the excluded location is not selected.
        const resultWithoutLocation = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: null,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(resultWithoutLocation).toEqual({
          available: true,
        });
      } finally {
        // Remove the exception so it cannot affect other tests.
        await cleanupException(exception.id);
      }
    });

    // Cancelled exceptions must not block appointment availability.
    it("allows an appointment during a cancelled availability exception", async () => {
      // Create the exception in its valid ACTIVE state first.
      const exception = await createException({
        professionalId: fixture.professionalId,
        locationId: null,
      });

      try {
        // Simulate the cancellation workflow and provide the required audit metadata.
        // The database constraint requires cancellation details for CANCELLED exceptions.
        await prisma.availabilityException.update({
          where: { id: exception.id },
          data: {
            status: "CANCELLED",
            cancelledAt: new Date(),
            cancelledById: fixture.userId,
          },
        });

        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: null,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toEqual({
          available: true,
        });
      } finally {
        // Remove the cancelled exception after verifying it does not block availability.
        await cleanupException(exception.id);
      }
    });
  });

  describe("reservation conflict validation", () => {
    // Create a real appointment because every reservation must reference one.
    // Each test owns and removes its temporary appointment and reservation.
    async function createReservation(data: {
      status: "HELD" | "CONFIRMED" | "EXPIRED" | "RELEASED";
      startAt?: Date;
      endAt?: Date;
      reservedStartAt?: Date;
      reservedEndAt?: Date;
      expiresAt?: Date;
    }) {
      const appointmentStartAt = data.startAt ?? fixture.startAt;
      const appointmentEndAt = data.endAt ?? fixture.endAt;

      const appointment = await prisma.appointment.create({
        data: {
          source: "ADMIN",
          patientName: "Reservation Test Patient",
          patientPhone: "+2348000000000",
          contactName: "Reservation Test Patient",
          contactPhone: "+2348000000000",
          serviceId: fixture.serviceId,
          preferredStartAt: appointmentStartAt,
          preferredEndAt: appointmentEndAt,
        },
      });

      try {
        const reservation = await prisma.appointmentReservation.create({
          data: {
            appointmentId: appointment.id,
            professionalId: fixture.professionalId,
            startAt: appointmentStartAt,
            endAt: appointmentEndAt,
            // The database requires the reserved interval to contain the
            // appointment interval. The default adds the service's 15-minute buffer.
            reservedStartAt: data.reservedStartAt ?? appointmentStartAt,
            reservedEndAt:
              data.reservedEndAt ??
              new Date(appointmentEndAt.getTime() + 15 * 60 * 1000),
            status: data.status,
            ...(data.expiresAt ? { expiresAt: data.expiresAt } : {}),
          },
        });

        return {
          appointmentId: appointment.id,
          reservationId: reservation.id,
        };
      } catch (error) {
        // Do not leave an orphan appointment if reservation creation fails.
        await prisma.appointment.delete({
          where: { id: appointment.id },
        });
        throw error;
      }
    }

    async function cleanupReservation(data: {
      appointmentId: string;
      reservationId: string;
    }) {
      await prisma.$transaction(async (tx) => {
        // Delete the reservation before its referenced appointment.
        await tx.appointmentReservation.delete({
          where: { id: data.reservationId },
        });

        await tx.appointment.delete({
          where: { id: data.appointmentId },
        });
      });
    }

    // A HELD reservation must block another appointment during the same interval.
    it("rejects an appointment that overlaps a HELD reservation", async () => {
      const reservation = await createReservation({
        status: "HELD",
      });

      try {
        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "RESERVATION_CONFLICT",
        });
      } finally {
        // Remove the temporary reservation and its appointment.
        await cleanupReservation(reservation);
      }
    }, 30_000);

    // A CONFIRMED reservation must also block another appointment.
    it("rejects an appointment that overlaps a CONFIRMED reservation", async () => {
      const reservation = await createReservation({
        status: "CONFIRMED",
      });

      try {
        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "RESERVATION_CONFLICT",
        });
      } finally {
        // Remove the temporary reservation and its appointment.
        await cleanupReservation(reservation);
      }
    }, 30_000);

    // The proposal workflow must change an expired hold to EXPIRED.
    // An elapsed expiresAt value alone does not release the HELD reservation.
    it("continues to block an expired HELD reservation until its status changes", async () => {
      const reservation = await createReservation({
        status: "HELD",
        expiresAt: new Date(Date.now() - 60 * 60 * 1000),
      });

      try {
        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toMatchObject({
          available: false,
          reason: "RESERVATION_CONFLICT",
        });
      } finally {
        // Remove the temporary reservation and its appointment.
        await cleanupReservation(reservation);
      }
    }, 30_000);

    // Reservations whose workflow status is no longer active must not block.
    it.each(["EXPIRED", "RELEASED"] as const)(
      "allows an appointment when the existing reservation is %s",
      async (status) => {
        const reservation = await createReservation({ status });

        try {
          const result = await evaluateAppointmentAvailability({
            professionalId: fixture.professionalId,
            serviceId: fixture.serviceId,
            locationId: fixture.locationId,
            mode: fixture.mode,
            startAt: fixture.startAt,
            endAt: fixture.endAt,
          });

          expect(result).toEqual({
            available: true,
          });
        } finally {
          // Remove the temporary reservation and its appointment.
          await cleanupReservation(reservation);
        }
      },
      30_000,
    );

    // Reservations outside the requested interval must not block availability.
    it("allows an appointment when the existing reservation does not overlap", async () => {
      const reservationStartAt = new Date(
        fixture.startAt.getTime() - 2 * 60 * 60 * 1000,
      );
      const reservationEndAt = new Date(
        fixture.startAt.getTime() - 60 * 60 * 1000,
      );

      const reservation = await createReservation({
        status: "CONFIRMED",
        startAt: reservationStartAt,
        endAt: reservationEndAt,
        reservedStartAt: reservationStartAt,
        reservedEndAt: new Date(reservationEndAt.getTime() + 15 * 60 * 1000),
      });

      try {
        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toEqual({
          available: true,
        });
      } finally {
        // Remove the temporary reservation and its appointment.
        await cleanupReservation(reservation);
      }
    }, 30_000);

    // Reservation intervals use half-open boundaries, so touching intervals do not overlap.
    it("allows an appointment when an existing reservation ends at its start time", async () => {
      const reservationStartAt = new Date(
        fixture.startAt.getTime() - 75 * 60 * 1000,
      );
      const reservationEndAt = new Date(
        fixture.startAt.getTime() - 15 * 60 * 1000,
      );

      const reservation = await createReservation({
        status: "CONFIRMED",
        startAt: reservationStartAt,
        endAt: reservationEndAt,
        reservedStartAt: reservationStartAt,
        reservedEndAt: fixture.startAt,
      });

      try {
        const result = await evaluateAppointmentAvailability({
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toEqual({
          available: true,
        });
      } finally {
        // Remove the temporary reservation and its appointment.
        await cleanupReservation(reservation);
      }
    }, 30_000);

    // Re-evaluating an appointment must ignore its own reservation.
    it("excludes reservations belonging to the supplied appointmentId", async () => {
      const reservation = await createReservation({
        status: "HELD",
      });

      try {
        const result = await evaluateAppointmentAvailability({
          appointmentId: reservation.appointmentId,
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toEqual({
          available: true,
        });
      } finally {
        // Remove the temporary reservation and its appointment.
        await cleanupReservation(reservation);
      }
    }, 30_000);

    // Re-evaluating a proposal may explicitly exclude its own reservation.
    it("excludes the reservation identified by excludeReservationId", async () => {
      const reservation = await createReservation({
        status: "HELD",
      });

      try {
        const result = await evaluateAppointmentAvailability({
          excludeReservationId: reservation.reservationId,
          professionalId: fixture.professionalId,
          serviceId: fixture.serviceId,
          locationId: fixture.locationId,
          mode: fixture.mode,
          startAt: fixture.startAt,
          endAt: fixture.endAt,
        });

        expect(result).toEqual({
          available: true,
        });
      } finally {
        // Remove the temporary reservation and its appointment.
        await cleanupReservation(reservation);
      }
    }, 30_000);
  });
});
