"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type CancelAvailabilityExceptionResult = {
  success: boolean;
  message: string;
};

export async function cancelAvailabilityException(
  exceptionId: string,
): Promise<CancelAvailabilityExceptionResult> {
  // 1. Check authentication.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to cancel an availability exception.",
    };
  }

  // 2. Check permission.
  const canCancel = await hasAdminPermission({
    availabilityExceptions: ["cancel"],
  });

  if (!canCancel) {
    return {
      success: false,
      message: "You are not authorised to cancel availability exceptions.",
    };
  }

  // 3. Validate the exception ID.
  const id = typeof exceptionId === "string" ? exceptionId.trim() : "";

  if (!id || id.length > 100) {
    return {
      success: false,
      message: "A valid availability exception must be selected.",
    };
  }

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        const exception = await tx.availabilityException.findUnique({
          where: { id },
          select: {
            id: true,
            status: true,
            professionalId: true,
            locationId: true,
            type: true,
            startAt: true,
            endAt: true,
            isAllDay: true,
            notes: true,
            createdAt: true,
            updatedAt: true,
            cancelledAt: true,
            cancelledById: true,
          },
        });

        if (!exception) {
          return { kind: "not-found" as const };
        }

        if (exception.status !== "ACTIVE") {
          return { kind: "not-active" as const };
        }

        const cancelledAt = new Date();

        const updatedException = await tx.availabilityException.update({
          where: {
            id: exception.id,
          },
          data: {
            status: "CANCELLED",
            cancelledAt,
            cancelledById: session.user.id,
          },
          select: {
            id: true,
            status: true,
            cancelledAt: true,
            cancelledById: true,
          },
        });

        // Record cancellation in the audit log.
        await tx.auditLog.create({
          data: {
            actorUserId: session.user.id,
            action: "AVAILABILITY_EXCEPTION_CANCELLED",
            entityType: "AvailabilityException",
            entityId: exception.id,
            previousValues: {
              status: exception.status,
              professionalId: exception.professionalId,
              locationId: exception.locationId,
              type: exception.type,
              startAt: exception.startAt.toISOString(),
              endAt: exception.endAt.toISOString(),
              isAllDay: exception.isAllDay,
              notes: exception.notes,
              createdAt: exception.createdAt.toISOString(),
              updatedAt: exception.updatedAt.toISOString(),
              cancelledAt: exception.cancelledAt?.toISOString() ?? null,
              cancelledById: exception.cancelledById,
            },
            newValues: {
              status: updatedException.status,
              cancelledAt: updatedException.cancelledAt?.toISOString() ?? null,
              cancelledById: updatedException.cancelledById,
            },
          },
        });

        return {
          kind: "success" as const,
          exceptionId: updatedException.id,
        };
      },
      {
        isolationLevel: "Serializable",
      },
    );

    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The availability exception could not be found.",
      };
    }

    if (result.kind === "not-active") {
      return {
        success: false,
        message: "This availability exception is already cancelled.",
      };
    }

    revalidatePath("/admin/availability-exceptions");
    revalidatePath(`/admin/availability-exceptions/${result.exceptionId}`);

    return {
      success: true,
      message: "Availability exception cancelled successfully.",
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
          "Another change occurred at the same time. Please refresh and try again.",
      };
    }

    console.error("Failed to cancel availability exception:", error);

    return {
      success: false,
      message: "Unable to cancel the availability exception. Please try again.",
    };
  }
}
