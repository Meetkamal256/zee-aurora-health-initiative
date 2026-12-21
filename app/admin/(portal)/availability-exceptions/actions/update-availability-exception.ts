  "use server";

  import { revalidatePath } from "next/cache";

  import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
  import { prisma } from "@/lib/db/prisma";

  type ExceptionType =
    | "ANNUAL_LEAVE"
    | "SICK_LEAVE"
    | "TRAINING"
    | "PERSONAL"
    | "ORGANISATION_CLOSURE"
    | "OTHER";

  type UpdateAvailabilityExceptionInput = {
    exceptionId: string;
    type: ExceptionType;
    isAllDay: boolean;
    startDate: string;
    endDate: string;
    startTime: string | null;
    endTime: string | null;
    notes: string;
  };

  type UpdateAvailabilityExceptionResult = {
    success: boolean;
    message: string;
  };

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

  export async function updateAvailabilityException(
    input: UpdateAvailabilityExceptionInput,
  ): Promise<UpdateAvailabilityExceptionResult> {
    // 1. Authenticate the administrator.
    const session = await getAdminSession();

    if (!session) {
      return {
        success: false,
        message: "You must be logged in to update an availability exception.",
      };
    }

    // 2. Check permission.
    const canUpdate = await hasAdminPermission({
      availabilityExceptions: ["update"],
    });

    if (!canUpdate) {
      return {
        success: false,
        message: "You do not have permission to update availability exceptions.",
      };
    }

    // 3. Validate the exception ID.
    const exceptionId =
      typeof input.exceptionId === "string" ? input.exceptionId.trim() : "";

    if (!exceptionId || exceptionId.length > 100) {
      return {
        success: false,
        message: "Please provide a valid availability exception.",
      };
    }

    // 4. Validate the submitted values.
    if (!EXCEPTION_TYPES.includes(input.type)) {
      return {
        success: false,
        message: "Please provide a valid exception type.",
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

    const notes = typeof input.notes === "string" ? input.notes.trim() : "";

    if (notes.length > 1000) {
      return {
        success: false,
        message: "Notes cannot exceed 1000 characters.",
      };
    }

    // 5. Convert the selected period into actual timestamps.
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
      // 6. Update the exception and record the changes in one transaction.
      const result = await prisma.$transaction(
        async (tx) => {
          // Only active exceptions can be edited.
          const existingException = await tx.availabilityException.findFirst({
            where: {
              id: exceptionId,
              status: "ACTIVE",
            },
            select: {
              id: true,
              professionalId: true,
              locationId: true,
              type: true,
              startAt: true,
              endAt: true,
              isAllDay: true,
              notes: true,
            },
          });

          if (!existingException) {
            return {
              kind: "not-found" as const,
            };
          }

          // Determine the existing scope from the database.
          // Scope and target assignments are intentionally immutable.
          const scope = existingException.professionalId
            ? "PROFESSIONAL"
            : existingException.locationId
              ? "LOCATION"
              : "ORGANISATION";

          const updatedException = await tx.availabilityException.update({
            where: {
              id: existingException.id,
            },
            data: {
              type: input.type,
              startAt,
              endAt,
              isAllDay: input.isAllDay,
              notes: notes || null,
            },
            select: {
              id: true,
            },
          });
          
          // Record the previous and updated values.
          await tx.auditLog.create({
            data: {
              actorUserId: session.user.id,
              action: "AVAILABILITY_EXCEPTION_UPDATED",
              entityType: "AvailabilityException",
              entityId: updatedException.id,
              previousValues: {
                scope,
                professionalId: existingException.professionalId,
                locationId: existingException.locationId,
                type: existingException.type,
                startAt: existingException.startAt.toISOString(),
                endAt: existingException.endAt.toISOString(),
                isAllDay: existingException.isAllDay,
                notes: existingException.notes,
              },
              newValues: {
                scope,
                professionalId: existingException.professionalId,
                locationId: existingException.locationId,
                type: input.type,
                startAt: startAt.toISOString(),
                endAt: endAt.toISOString(),
                isAllDay: input.isAllDay,
                notes: notes || null,
              },
            },
          });
          
          return {
            kind: "success" as const,
          };
        },
        {
          isolationLevel: "Serializable",
        },
      );
      
      // 7. Handle expected transaction results.
      if (result.kind === "not-found") {
        return {
          success: false,
          message:
            "This availability exception could not be found or is no longer active.",
        };
      }
      
      // 8. Refresh the relevant admin pages.
      revalidatePath("/admin/availability-exceptions");
      revalidatePath(`/admin/availability-exceptions/${exceptionId}`);
      revalidatePath(`/admin/availability-exceptions/${exceptionId}/edit`);
      revalidatePath("/admin/availability");
      
      return {
        success: true,
        message: "Availability exception updated successfully.",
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
      
      console.error("Failed to update availability exception:", error);
      
      return {
        success: false,
        message: "Unable to update the availability exception. Please try again.",
      };
    }
  }
