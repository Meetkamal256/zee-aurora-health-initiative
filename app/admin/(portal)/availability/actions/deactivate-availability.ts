"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type DeactivateAvailabilityResult = {
  success: boolean;
  message: string;
};

export async function deactivateAvailability(
  availabilityId: string,
): Promise<DeactivateAvailabilityResult> {
  // 1. Check authentication.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to deactivate an availability schedule.",
    };
  }

  // 2. Check permission.
  const canDeactivate = await hasAdminPermission({
    availability: ["deactivate"],
  });

  if (!canDeactivate) {
    return {
      success: false,
      message: "You are not authorised to deactivate availability schedules.",
    };
  }

  // 3. Validate the schedule ID.
  const id = typeof availabilityId === "string" ? availabilityId.trim() : "";

  if (!id) {
    return {
      success: false,
      message: "A valid availability schedule must be selected.",
    };
  }

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        const availability = await tx.professionalAvailability.findUnique({
          where: { id },
          select: {
            id: true,
            isActive: true,
            professionalId: true,
            professionalLocationId: true,
            mode: true,
            dayOfWeek: true,
            startTime: true,
            endTime: true,
            effectiveFrom: true,
            effectiveUntil: true,
          },
        });

        if (!availability) {
          return { kind: "not-found" as const };
        }

        if (!availability.isActive) {
          return { kind: "already-inactive" as const };
        }

        const updatedAvailability = await tx.professionalAvailability.update({
          where: { id: availability.id },
          data: { isActive: false },
          select: { id: true },
        });

        // Record deactivation in the audit log.
        await tx.auditLog.create({
          data: {
            actorUserId: session.user.id,
            action: "PROFESSIONAL_AVAILABILITY_DEACTIVATED",
            entityType: "ProfessionalAvailability",
            entityId: availability.id,
            previousValues: {
              isActive: true,
              professionalId: availability.professionalId,
              professionalLocationId: availability.professionalLocationId,
              mode: availability.mode,
              dayOfWeek: availability.dayOfWeek,
              startTime: availability.startTime.toISOString(),
              endTime: availability.endTime.toISOString(),
              effectiveFrom: availability.effectiveFrom?.toISOString() ?? null,
              effectiveUntil:
                availability.effectiveUntil?.toISOString() ?? null,
            },
            newValues: {
              isActive: false,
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

    if (result.kind === "not-found") {
      return {
        success: false,
        message: "The availability schedule could not be found.",
      };
    }

    if (result.kind === "already-inactive") {
      return {
        success: false,
        message: "This availability schedule is already inactive.",
      };
    }

    revalidatePath("/admin/availability");

    return {
      success: true,
      message: "Availability schedule deactivated successfully.",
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

    console.error("Failed to deactivate availability schedule:", error);

    return {
      success: false,
      message: "Unable to deactivate the schedule. Please try again.",
    };
  }
}
