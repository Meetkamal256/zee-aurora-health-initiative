import {
  calculateReservedEndAt,
  getDateKey,
  getLagosDateTime,
  getTimeInMinutes,
  hasExpectedDuration,
  isValidAppointmentInterval,
  isWithinAvailabilityWindow,
} from "./appointment-availability-utils";

import type { Prisma } from "@/generated/prisma/client";
import { AppointmentMode } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { evaluateProfessionalEligibility } from "@/app/admin/(portal)/healthcare-professionals/lib/evaluate-professional-eligibility";
import type {
  AppointmentAvailabilityFailureReason,
  AppointmentAvailabilityInput,
  AppointmentAvailabilityResult,
} from "../types";

function failure(
  reason: AppointmentAvailabilityFailureReason,
  message: string,
): AppointmentAvailabilityResult {
  return {
    available: false,
    reason,
    message,
  };
}

export async function evaluateAppointmentAvailability(
  input: AppointmentAvailabilityInput,
  db: Prisma.TransactionClient = prisma,
): Promise<AppointmentAvailabilityResult> {
  const {
    appointmentId,
    professionalId,
    serviceId,
    locationId,
    mode,
    startAt,
    endAt,
    excludeReservationId,
  } = input;

  // Validate the supplied appointment interval.
  if (!isValidAppointmentInterval(startAt, endAt)) {
    return failure(
      "INVALID_APPOINTMENT_TIME",
      "The appointment start and end times are invalid.",
    );
  }

  // Load the professional, service and their existing assignment.
  const [professional, service, assignment] = await Promise.all([
    db.healthcareProfessional.findUnique({
      where: { id: professionalId },
      select: {
        id: true,
        profileStatus: true,
        operationalStatus: true,
        credentials: {
          select: {
            credentialName: true,
            credentialType: true,
            issuingBody: true,
            issueDate: true,
            expiryDate: true,
            verificationStatus: true,
          },
        },
      },
    }),

    db.healthcareService.findUnique({
      where: { id: serviceId },
      include: {
        category: {
          select: { isActive: true },
        },
        appointmentModes: {
          select: { mode: true },
        },
        credentialRequirementGroups: {
          include: {
            requirements: {
              select: {
                credentialType: true,
                credentialName: true,
                issuingBody: true,
              },
            },
          },
        },
      },
    }),

    db.professionalService.findUnique({
      where: {
        professionalId_serviceId: {
          professionalId,
          serviceId,
        },
      },
      include: {
        modes: {
          select: { mode: true },
        },
      },
    }),
  ]);

  if (!professional) {
    return failure(
      "PROFESSIONAL_NOT_FOUND",
      "The selected healthcare professional could not be found.",
    );
  }

  if (
    professional.profileStatus !== "APPROVED" ||
    professional.operationalStatus !== "ACTIVE"
  ) {
    return failure(
      "PROFESSIONAL_INACTIVE",
      "The selected healthcare professional is not approved and operationally active.",
    );
  }

  if (!service) {
    return failure(
      "SERVICE_NOT_FOUND",
      "The selected healthcare service could not be found.",
    );
  }

  if (!service.isActive || service.eligibilityStatus !== "APPROVED") {
    return failure(
      "SERVICE_INELIGIBLE",
      "The healthcare service is not active and approved.",
    );
  }

  if (!assignment || !assignment.isActive) {
    return failure(
      "PROFESSIONAL_NOT_ASSIGNED",
      "The healthcare professional does not have an active assignment to this service.",
    );
  }

  // The selected mode must be supported by both the service and assignment.
  const serviceSupportsMode = service.appointmentModes.some(
    (item) => item.mode === mode,
  );

  const professionalSupportsMode = assignment.modes.some(
    (item) => item.mode === mode,
  );

  if (!serviceSupportsMode || !professionalSupportsMode) {
    return failure(
      "MODE_NOT_SUPPORTED",
      "The selected appointment mode is not supported by this service and professional.",
    );
  }

  // Reuse the existing credential and service eligibility rules.
  const eligibility = evaluateProfessionalEligibility({
    professional: {
      profileStatus: professional.profileStatus,
      operationalStatus: professional.operationalStatus,
      credentials: professional.credentials,
    },
    service: {
      eligibilityStatus: service.eligibilityStatus,
      isActive: service.isActive,
      acceptsAppointments: service.acceptsAppointments,
      category: service.category,
      appointmentModes: service.appointmentModes,
      credentialRequirementGroups: service.credentialRequirementGroups,
    },
    assignment: {
      isActive: assignment.isActive,
      modes: assignment.modes,
    },
  });

  if (!eligibility.isEligible) {
    return failure("SERVICE_INELIGIBLE", eligibility.reasons.join(" "));
  }

  if (!service.defaultDurationMinutes || service.defaultDurationMinutes <= 0) {
    return failure(
      "SERVICE_INELIGIBLE",
      "The healthcare service does not have a valid default appointment duration.",
    );
  }

  if (!hasExpectedDuration(startAt, endAt, service.defaultDurationMinutes)) {
    return failure(
      "INVALID_APPOINTMENT_TIME",
      `This service requires an appointment duration of ${service.defaultDurationMinutes} minutes.`,
    );
  }

  // The service buffer is reserved after the appointment.
  const reservedEndAt = calculateReservedEndAt(endAt, service.bufferMinutes);

  const startLocal = getLagosDateTime(startAt);
  const endLocal = getLagosDateTime(reservedEndAt);

  if (!startLocal.dayOfWeek || endLocal.dateKey !== startLocal.dateKey) {
    return failure(
      "NO_AVAILABILITY",
      "The appointment and its required buffer must fit within the professional's availability for the same day.",
    );
  }

  // IN_PERSON appointments require a location.
  if (mode === AppointmentMode.IN_PERSON && !locationId) {
    return failure(
      "LOCATION_UNAVAILABLE",
      "An active location must be selected for an in-person appointment.",
    );
  }

  let professionalLocationId: string | null = null;

  if (locationId) {
    const professionalLocation = await db.professionalLocation.findUnique({
      where: {
        professionalId_locationId: {
          professionalId,
          locationId,
        },
      },
      select: {
        id: true,
        isActive: true,
        location: {
          select: {
            isActive: true,
          },
        },
      },
    });

    if (
      !professionalLocation ||
      !professionalLocation.isActive ||
      !professionalLocation.location.isActive
    ) {
      return failure(
        "LOCATION_UNAVAILABLE",
        "The professional is not actively assigned to the selected location, or the location is inactive.",
      );
    }

    professionalLocationId = professionalLocation.id;
  }

  // Check organisation, location and professional exceptions.
  const exceptions = await db.availabilityException.findMany({
    where: {
      status: "ACTIVE",
      startAt: { lt: reservedEndAt },
      endAt: { gt: startAt },
      OR: [
        {
          professionalId: null,
          locationId: null,
        },
        ...(locationId ? [{ locationId }] : []),
        {
          professionalId,
          locationId: null,
        },
        ...(locationId ? [{ professionalId, locationId }] : []),
      ],
    },
    select: {
      id: true,
    },
  });

  if (exceptions.length > 0) {
    return failure(
      "AVAILABILITY_EXCEPTION",
      "The requested time overlaps an active availability exception.",
    );
  }

  // Global IN_PERSON availability applies to every active assigned location.
  // Location-specific availability applies only to its assigned location.
  const availability = await db.professionalAvailability.findMany({
    where: {
      professionalId,
      mode,
      isActive: true,
      dayOfWeek: startLocal.dayOfWeek,
      OR: [
        { professionalLocationId: null },
        ...(professionalLocationId ? [{ professionalLocationId }] : []),
      ],
    },
    select: {
      startTime: true,
      endTime: true,
      effectiveFrom: true,
      effectiveUntil: true,
    },
  });

  const hasMatchingAvailability = availability.some((schedule) => {
    const effectiveFrom = schedule.effectiveFrom
      ? getDateKey(schedule.effectiveFrom)
      : null;

    const effectiveUntil = schedule.effectiveUntil
      ? getDateKey(schedule.effectiveUntil)
      : null;

    if (
      (effectiveFrom && startLocal.dateKey < effectiveFrom) ||
      (effectiveUntil && startLocal.dateKey > effectiveUntil)
    ) {
      return false;
    }

    const scheduleStart = getTimeInMinutes(schedule.startTime);
    const scheduleEnd = getTimeInMinutes(schedule.endTime);

    return isWithinAvailabilityWindow(
      scheduleStart,
      scheduleEnd,
      startLocal.minutes,
      endLocal.minutes,
    );
  });

  if (!hasMatchingAvailability) {
    return failure(
      "NO_AVAILABILITY",
      "The professional is not available for the complete appointment duration and required buffer at this time.",
    );
  }

  // Check both temporary holds and confirmed reservations.
  // Expired HELD reservations must be transitioned to EXPIRED by the
  // proposal workflow before a new reservation is created.
  const reservationConflict = await db.appointmentReservation.findFirst({
    where: {
      professionalId,
      status: {
        in: ["HELD", "CONFIRMED"],
      },
      reservedStartAt: { lt: reservedEndAt },
      reservedEndAt: { gt: startAt },
      ...(appointmentId ? { appointmentId: { not: appointmentId } } : {}),
      ...(excludeReservationId ? { id: { not: excludeReservationId } } : {}),
    },
    select: {
      id: true,
    },
  });

  if (reservationConflict) {
    return failure(
      "RESERVATION_CONFLICT",
      "The professional already has a held or confirmed reservation during the requested time.",
    );
  }

  return {
    available: true,
  };
}
