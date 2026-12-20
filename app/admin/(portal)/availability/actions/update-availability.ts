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

type UpdateAvailabilityInput = {
  availabilityId: string;
  professionalId: string;
  professionalLocationId?: string | null;
  mode: AppointmentMode;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  effectiveFrom?: string | null;
  effectiveUntil?: string | null;
};

type UpdateAvailabilityResult = {
  success: boolean;
  message: string;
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

export async function updateAvailability(
  input: UpdateAvailabilityInput,
): Promise<UpdateAvailabilityResult> {
  // 1. Check authentication.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to update availability schedules.",
    };
  }

  // 2. Check permission.
  const canUpdate = await hasAdminPermission({
    availability: ["update"],
  });

  if (!canUpdate) {
    return {
      success: false,
      message: "You are not authorised to update availability schedules.",
    };
  }

  // 3. Clean and validate submitted values.
  const availabilityId =
    typeof input?.availabilityId === "string"
      ? input.availabilityId.trim()
      : "";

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

  const locationIdValue = input?.professionalLocationId;

  if (
    locationIdValue !== undefined &&
    locationIdValue !== null &&
    typeof locationIdValue !== "string"
  ) {
    return {
      success: false,
      message: "Please provide a valid healthcare location assignment.",
    };
  }

  const professionalLocationId =
    typeof locationIdValue === "string" ? locationIdValue.trim() || null : null;

  if (!availabilityId) {
    return {
      success: false,
      message: "A valid availability schedule must be selected.",
    };
  }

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

  // Only in-person schedules can be assigned to physical locations.
  if (professionalLocationId && mode !== "IN_PERSON") {
    return {
      success: false,
      message:
        "Only in-person availability schedules can be assigned to a healthcare location.",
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

  const effectiveFrom = parseDateOnly(effectiveFromValue);
  const effectiveUntil = parseDateOnly(effectiveUntilValue);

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
    const result = await prisma.$transaction(
      async (tx) => {
        // 4. Retrieve the existing schedule.
        const existingAvailability =
          await tx.professionalAvailability.findUnique({
            where: {
              id: availabilityId,
            },
            select: {
              id: true,
              professionalId: true,
              professionalLocationId: true,
              mode: true,
              dayOfWeek: true,
              startTime: true,
              endTime: true,
              effectiveFrom: true,
              effectiveUntil: true,
              isActive: true,
            },
          });

        if (!existingAvailability) {
          return {
            kind: "not-found" as const,
          };
        }

        // 5. Validate the selected professional.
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

        if (
          !professional ||
          professional.profileStatus !== "APPROVED" ||
          professional.operationalStatus !== "ACTIVE"
        ) {
          return {
            kind: "professional-unavailable" as const,
          };
        }

        // 6. Validate the selected location assignment.
        if (professionalLocationId) {
          const assignment = await tx.professionalLocation.findFirst({
            where: {
              id: professionalLocationId,
              professionalId,
              isActive: true,
              location: {
                isActive: true,
              },
            },
            select: {
              id: true,
            },
          });

          if (!assignment) {
            // Allow an unchanged existing inactive assignment to remain
            // associated with its schedule. This preserves historical
            // context when editing other schedule details.
            const isUnchangedExistingAssignment =
              existingAvailability.professionalId === professionalId &&
              existingAvailability.professionalLocationId ===
                professionalLocationId;

            if (!isUnchangedExistingAssignment) {
              return {
                kind: "location-assignment-unavailable" as const,
              };
            }
          }
        }

        // 7. Check for overlapping active schedules.
        // The current schedule is excluded from the conflict query.
        // Inactive schedules remain editable without blocking other schedules.
        if (existingAvailability.isActive) {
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

          const overlappingSchedule =
            await tx.professionalAvailability.findFirst({
              where: {
                id: {
                  not: availabilityId,
                },
                professionalId,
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
            });

          if (overlappingSchedule) {
            return {
              kind: "overlap" as const,
            };
          }
        }

        // 8. Update the schedule without changing its active status.
        const updatedAvailability = await tx.professionalAvailability.update({
          where: {
            id: availabilityId,
          },
          data: {
            professionalId,
            professionalLocationId,
            mode,
            dayOfWeek,
            startTime,
            endTime,
            effectiveFrom,
            effectiveUntil,
          },
          select: {
            id: true,
          },
        });

        // 9. Record previous and new values in the audit log.
        await tx.auditLog.create({
          data: {
            actorUserId: session.user.id,
            action: "PROFESSIONAL_AVAILABILITY_UPDATED",
            entityType: "ProfessionalAvailability",
            entityId: availabilityId,
            previousValues: {
              professionalId: existingAvailability.professionalId,
              professionalLocationId:
                existingAvailability.professionalLocationId,
              mode: existingAvailability.mode,
              dayOfWeek: existingAvailability.dayOfWeek,
              startTime: existingAvailability.startTime.toISOString(),
              endTime: existingAvailability.endTime.toISOString(),
              effectiveFrom:
                existingAvailability.effectiveFrom?.toISOString() ?? null,
              effectiveUntil:
                existingAvailability.effectiveUntil?.toISOString() ?? null,
              isActive: existingAvailability.isActive,
            },
            newValues: {
              professionalId,
              professionalLocationId,
              mode,
              dayOfWeek,
              startTime: startTimeValue,
              endTime: endTimeValue,
              effectiveFrom: effectiveFromValue || null,
              effectiveUntil: effectiveUntilValue || null,
              isActive: existingAvailability.isActive,
            },
          },
        });

        return {
          kind: "success" as const,
          availabilityId: updatedAvailability.id,
        };
      },
      {
        isolationLevel: "Serializable",
      },
    );

    // 10. Handle expected transaction results.
    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The availability schedule could not be found.",
      };
    }

    if (result.kind === "professional-unavailable") {
      return {
        success: false,
        message:
          "Only approved and active healthcare professionals can have availability schedules.",
      };
    }

    if (result.kind === "location-assignment-unavailable") {
      return {
        success: false,
        message:
          "The selected location is no longer available for this professional. Please select an active assigned location.",
      };
    }

    if (result.kind === "overlap") {
      return {
        success: false,
        message:
          "This schedule overlaps with another active schedule for the selected professional and day. Schedules cannot overlap across appointment modes or locations.",
      };
    }

    revalidatePath("/admin/availability");
    revalidatePath(`/admin/availability/${availabilityId}/edit`);

    return {
      success: true,
      message: "Availability schedule updated successfully.",
    };
  } catch (error) {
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

    console.error("Failed to update availability schedule:", error);

    return {
      success: false,
      message: "Unable to update the availability schedule. Please try again.",
    };
  }
}
