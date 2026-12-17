"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type AppointmentMode = "IN_PERSON" | "HOME_VISIT" | "VIRTUAL";

type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

type CreateAvailabilityInput = {
  professionalId: string;
  mode: AppointmentMode;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  effectiveFrom?: string | null;
  effectiveUntil?: string | null;
};

type CreateAvailabilityResult = {
  success: boolean;
  message: string;
  availabilityId?: string;
};

const APPOINTMENT_MODES: AppointmentMode[] = [
  "IN_PERSON",
  "HOME_VISIT",
  "VIRTUAL",
];

const DAYS_OF_WEEK: DayOfWeek[] = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

function parseTime(value: string): Date | null {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    return null;
  }

  const [hours, minutes] = value.split(":").map(Number);

  return new Date(Date.UTC(1970, 0, 1, hours, minutes, 0, 0));
}

function parseDateOnly(value?: string | null): Date | null {
  if (!value) return null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return date;
}

export async function createAvailability(
  input: CreateAvailabilityInput,
): Promise<CreateAvailabilityResult> {
  // 1. Check authentication.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to create an availability schedule.",
    };
  }

  // 2. Check availability creation permission.
  const canCreate = await hasAdminPermission({
    availability: ["create"],
  });

  if (!canCreate) {
    return {
      success: false,
      message: "You are not authorised to create availability schedules.",
    };
  }

  // 3. Clean and validate the submitted values.
  const professionalId =
    typeof input?.professionalId === "string"
      ? input.professionalId.trim()
      : "";

  const mode = input?.mode;
  const dayOfWeek = input?.dayOfWeek;

  const startTimeValue =
    typeof input?.startTime === "string" ? input.startTime.trim() : "";

  const endTimeValue =
    typeof input?.endTime === "string" ? input.endTime.trim() : "";

  const effectiveFromValue =
    typeof input?.effectiveFrom === "string" ? input.effectiveFrom.trim() : "";

  const effectiveUntilValue =
    typeof input?.effectiveUntil === "string"
      ? input.effectiveUntil.trim()
      : "";

  if (!professionalId) {
    return {
      success: false,
      message: "Please select a healthcare professional.",
    };
  }

  if (!APPOINTMENT_MODES.includes(mode)) {
    return {
      success: false,
      message: "Please select a valid appointment mode.",
    };
  }

  if (!DAYS_OF_WEEK.includes(dayOfWeek)) {
    return {
      success: false,
      message: "Please select a valid day of the week.",
    };
  }

  const startTime = parseTime(startTimeValue);
  const endTime = parseTime(endTimeValue);

  if (!startTime || !endTime) {
    return {
      success: false,
      message: "Please provide valid start and end times.",
    };
  }

  if (startTime >= endTime) {
    return {
      success: false,
      message: "The end time must be later than the start time.",
    };
  }

  const effectiveFrom = effectiveFromValue
    ? parseDateOnly(effectiveFromValue)
    : null;

  const effectiveUntil = effectiveUntilValue
    ? parseDateOnly(effectiveUntilValue)
    : null;

  if (effectiveFromValue && !effectiveFrom) {
    return {
      success: false,
      message: "Please provide a valid effective start date.",
    };
  }

  if (effectiveUntilValue && !effectiveUntil) {
    return {
      success: false,
      message: "Please provide a valid effective end date.",
    };
  }

  if (effectiveFrom && effectiveUntil && effectiveUntil < effectiveFrom) {
    return {
      success: false,
      message: "The effective end date cannot be earlier than the start date.",
    };
  }

  try {
    // 4. Check the professional and existing schedules, then create
    // the schedule and audit record in one transaction.
    const result = await prisma.$transaction(
      async (tx) => {
        const professional = await tx.healthcareProfessional.findUnique({
          where: {
            id: professionalId,
          },
          select: {
            id: true,
            profileStatus: true,
            operationalStatus: true,
          },
        });

        if (!professional) {
          return {
            kind: "professional-not-found" as const,
          };
        }

        if (
          professional.profileStatus !== "APPROVED" ||
          professional.operationalStatus !== "ACTIVE"
        ) {
          return {
            kind: "professional-unavailable" as const,
          };
        }

        // Build the effective-date overlap conditions.
        const dateConditions = [];

        if (effectiveUntil) {
          dateConditions.push({
            OR: [
              { effectiveFrom: null },
              { effectiveFrom: { lte: effectiveUntil } },
            ],
          });
        }

        if (effectiveFrom) {
          dateConditions.push({
            OR: [
              { effectiveUntil: null },
              { effectiveUntil: { gte: effectiveFrom } },
            ],
          });
        }

        // Check for an overlapping active global schedule,
        // regardless of appointment mode.
        const overlappingSchedule = await tx.professionalAvailability.findFirst(
          {
            where: {
              professionalId,
              professionalLocationId: null,
              dayOfWeek,
              isActive: true,
              startTime: {
                lt: endTime,
              },
              endTime: {
                gt: startTime,
              },
              AND: dateConditions,
            },
            select: {
              id: true,
            },
          },
        );

        if (overlappingSchedule) {
          return {
            kind: "overlap" as const,
          };
        }

        const availability = await tx.professionalAvailability.create({
          data: {
            professionalId,
            professionalLocationId: null,
            mode,
            dayOfWeek,
            startTime,
            endTime,
            effectiveFrom,
            effectiveUntil,
            isActive: true,
          },
          select: {
            id: true,
          },
        });

        // Record schedule creation in the audit log.
        await tx.auditLog.create({
          data: {
            actorUserId: session.user.id,
            action: "PROFESSIONAL_AVAILABILITY_CREATED",
            entityType: "ProfessionalAvailability",
            entityId: availability.id,
            newValues: {
              professionalId,
              professionalLocationId: null,
              mode,
              dayOfWeek,
              startTime: startTimeValue,
              endTime: endTimeValue,
              effectiveFrom: effectiveFromValue || null,
              effectiveUntil: effectiveUntilValue || null,
              isActive: true,
            },
          },
        });

        return {
          kind: "success" as const,
          availabilityId: availability.id,
        };
      },
      {
        isolationLevel: "Serializable",
      },
    );

    // 5. Handle expected transaction results.
    if (result.kind === "professional-not-found") {
      return {
        success: false,
        message: "The selected healthcare professional could not be found.",
      };
    }

    if (result.kind === "professional-unavailable") {
      return {
        success: false,
        message:
          "Only approved and active healthcare professionals can have availability schedules.",
      };
    }

    if (result.kind === "overlap") {
      return {
        success: false,
        message:
          "This schedule overlaps with an existing active schedule for the selected professional and day, regardless of appointment mode.",
      };
    }

    // 6. Refresh the Availability page.
    revalidatePath("/admin/availability");

    return {
      success: true,
      message: "Availability schedule created successfully.",
      availabilityId: result.availabilityId,
    };
  } catch (error) {
    // Handle concurrent transaction conflicts.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2034"
    ) {
      return {
        success: false,
        message:
          "Another schedule change occurred at the same time. Please refresh and try again.",
      };
    }

    console.error("Failed to create availability schedule:", error);

    return {
      success: false,
      message: "Unable to create the availability schedule. Please try again.",
    };
  }
}
