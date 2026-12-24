"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type ExceptionScope = "ORGANISATION" | "LOCATION" | "PROFESSIONAL";

type ExceptionType =
  | "ANNUAL_LEAVE"
  | "SICK_LEAVE"
  | "TRAINING"
  | "PERSONAL"
  | "ORGANISATION_CLOSURE"
  | "OTHER";

type CreateAvailabilityExceptionInput = {
  scope: ExceptionScope;
  type: ExceptionType;
  professionalId: string | null;
  locationId: string | null;
  isAllDay: boolean;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
  notes: string;
};

type CreateAvailabilityExceptionResult = {
  success: boolean;
  message: string;
  exceptionId?: string;
};

const EXCEPTION_SCOPES: ExceptionScope[] = [
  "ORGANISATION",
  "LOCATION",
  "PROFESSIONAL",
];

const EXCEPTION_TYPES: ExceptionType[] = [
  "ANNUAL_LEAVE",
  "SICK_LEAVE",
  "TRAINING",
  "PERSONAL",
  "ORGANISATION_CLOSURE",
  "OTHER",
];

// Nigeria uses UTC+01:00 throughout the year.
const LAGOS_UTC_OFFSET = "+01:00";

function parseDateOnly(value: string): Date | null {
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

function addOneDay(date: Date): string {
  const nextDate = new Date(date);

  nextDate.setUTCDate(nextDate.getUTCDate() + 1);

  return nextDate.toISOString().slice(0, 10);
}

function parseLagosDateTime(date: string, time: string): Date | null {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return null;
  }

  const dateTime = new Date(`${date}T${time}:00.000${LAGOS_UTC_OFFSET}`);

  return Number.isNaN(dateTime.getTime()) ? null : dateTime;
}

function parseLagosDateStart(date: string): Date {
  return new Date(`${date}T00:00:00.000${LAGOS_UTC_OFFSET}`);
}

export async function createAvailabilityException(
  input: CreateAvailabilityExceptionInput,
): Promise<CreateAvailabilityExceptionResult> {
  // 1. Authenticate the administrator.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to create an availability exception.",
    };
  }

  // 2. Check permission.
  const canCreate = await hasAdminPermission({
    availabilityExceptions: ["create"],
  });

  if (!canCreate) {
    return {
      success: false,
      message: "You do not have permission to create availability exceptions.",
    };
  }

  // 3. Validate the submitted values.
  if (
    !EXCEPTION_SCOPES.includes(input.scope) ||
    !EXCEPTION_TYPES.includes(input.type)
  ) {
    return {
      success: false,
      message: "Please provide a valid exception scope and type.",
    };
  }

  if (typeof input.isAllDay !== "boolean") {
    return {
      success: false,
      message: "Please provide a valid exception duration.",
    };
  }

  if (
    typeof input.startDate !== "string" ||
    typeof input.endDate !== "string"
  ) {
    return {
      success: false,
      message: "Please provide a valid start and end date.",
    };
  }

  const startDate = parseDateOnly(input.startDate);
  const endDate = parseDateOnly(input.endDate);

  if (!startDate || !endDate) {
    return {
      success: false,
      message: "Please provide valid start and end dates.",
    };
  }

  if (endDate < startDate) {
    return {
      success: false,
      message: "The end date cannot be earlier than the start date.",
    };
  }
  
  const professionalId =
    typeof input.professionalId === "string" && input.professionalId.trim()
      ? input.professionalId.trim()
      : null;

  const locationId =
    typeof input.locationId === "string" && input.locationId.trim()
      ? input.locationId.trim()
      : null;

  const notes = typeof input.notes === "string" ? input.notes.trim() : "";

  if (notes.length > 1000) {
    return {
      success: false,
      message: "Notes cannot exceed 1000 characters.",
    };
  }

  // Validate that the selected IDs match the requested scope.
  if (input.scope === "ORGANISATION" && (professionalId || locationId)) {
    return {
      success: false,
      message:
        "Organisation-wide exceptions cannot have a professional or location.",
    };
  }

  if (input.scope === "LOCATION" && (!locationId || professionalId)) {
    return {
      success: false,
      message: "Please select a valid location for this exception.",
    };
  }

  if (input.scope === "PROFESSIONAL" && !professionalId) {
    return {
      success: false,
      message: "Please select a healthcare professional.",
    };
  }

  // 4. Convert the selected period into actual timestamps.
  let startAt: Date;
  let endAt: Date;

  if (input.isAllDay) {
    // The UI end date is inclusive.
    // Store the following midnight as the exclusive end boundary.
    startAt = parseLagosDateStart(input.startDate);

    const exclusiveEndDate = addOneDay(endDate);
    endAt = parseLagosDateStart(exclusiveEndDate);
  } else {
    if (
      typeof input.startTime !== "string" ||
      typeof input.endTime !== "string"
    ) {
      return {
        success: false,
        message: "Please provide both a start time and an end time.",
      };
    }

    const parsedStartAt = parseLagosDateTime(input.startDate, input.startTime);

    const parsedEndAt = parseLagosDateTime(input.endDate, input.endTime);

    if (!parsedStartAt || !parsedEndAt) {
      return {
        success: false,
        message: "Please provide valid start and end times.",
      };
    }

    startAt = parsedStartAt;
    endAt = parsedEndAt;
  }

  if (startAt >= endAt) {
    return {
      success: false,
      message: "The exception end must be later than its start.",
    };
  }

  try {
    // 5. Validate the selected records and create the exception
    // and audit log in one transaction.
    const result = await prisma.$transaction(
      async (tx) => {
        // Validate the professional when the scope is professional-specific.
        if (professionalId) {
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
        }

        // Validate a location-wide exception.
        if (input.scope === "LOCATION" && locationId) {
          const location = await tx.healthcareLocation.findFirst({
            where: {
              id: locationId,
              isActive: true,
            },
            select: {
              id: true,
            },
          });

          if (!location) {
            return {
              kind: "location-unavailable" as const,
            };
          }
        }

        // For professional-specific exceptions, ensure the selected
        // location is an active assignment belonging to that professional.
        if (input.scope === "PROFESSIONAL" && professionalId && locationId) {
          const assignment = await tx.professionalLocation.findFirst({
            where: {
              professionalId,
              locationId,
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
            return {
              kind: "location-assignment-unavailable" as const,
            };
          }
        }

        const exception = await tx.availabilityException.create({
          data: {
            professionalId,
            locationId,
            type: input.type,
            status: "ACTIVE",
            startAt,
            endAt,
            isAllDay: input.isAllDay,
            notes: notes || null,
            createdById: session.user.id,
          },
          select: {
            id: true,
          },
        });

        // Record exception creation in the audit log.
        await tx.auditLog.create({
          data: {
            actorUserId: session.user.id,
            action: "AVAILABILITY_EXCEPTION_CREATED",
            entityType: "AvailabilityException",
            entityId: exception.id,
            newValues: {
              scope: input.scope,
              professionalId,
              locationId,
              type: input.type,
              status: "ACTIVE",
              startAt: startAt.toISOString(),
              endAt: endAt.toISOString(),
              isAllDay: input.isAllDay,
              notes: notes || null,
            },
          },
        });

        return {
          kind: "success" as const,
          exceptionId: exception.id,
        };
      },
      {
        isolationLevel: "Serializable",
      },
    );

    // 6. Handle expected transaction results.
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
          "Only approved and active healthcare professionals can have availability exceptions.",
      };
    }

    if (result.kind === "location-unavailable") {
      return {
        success: false,
        message:
          "The selected healthcare location is no longer active. Please refresh and select another location.",
      };
    }

    if (result.kind === "location-assignment-unavailable") {
      return {
        success: false,
        message:
          "The selected location is no longer actively assigned to this professional.",
      };
    }

    // 7. Refresh the relevant admin pages.
    revalidatePath("/admin/availability-exceptions");
    revalidatePath("/admin/availability");

    return {
      success: true,
      message: "Availability exception created successfully.",
      exceptionId: result.exceptionId,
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
          "Another change occurred at the same time. Please refresh and try again.",
      };
    }

    console.error("Failed to create availability exception:", error);

    return {
      success: false,
      message: "Unable to create the availability exception. Please try again.",
    };
  }
}
