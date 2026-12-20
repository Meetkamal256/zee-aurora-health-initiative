"use server";

import { revalidatePath } from "next/cache";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type ActivateAvailabilityResult = {
  success: boolean;
  message: string;
};

export async function activateAvailability(
  availabilityId: string,
): Promise<ActivateAvailabilityResult> {
  // 1. Check authentication.
  const session = await getAdminSession();

  if (!session) {
    return {
      success: false,
      message: "You must be logged in to activate an availability schedule.",
    };
  }

  // 2. Check permission.
  const canActivate = await hasAdminPermission({
    availability: ["update"],
  });

  if (!canActivate) {
    return {
      success: false,
      message: "You are not authorised to activate availability schedules.",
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

        if (availability.isActive) {
          return { kind: "already-active" as const };
        }

        // A location-specific schedule is only valid for in-person appointments.
        if (
          availability.professionalLocationId &&
          availability.mode !== "IN_PERSON"
        ) {
          return { kind: "invalid-location-mode" as const };
        }

        // Check that the professional is still eligible.
        const professional = await tx.healthcareProfessional.findUnique({
          where: { id: availability.professionalId },
          select: {
            profileStatus: true,
            operationalStatus: true,
          },
        });

        if (
          !professional ||
          professional.profileStatus !== "APPROVED" ||
          professional.operationalStatus !== "ACTIVE"
        ) {
          return { kind: "professional-unavailable" as const };
        }

        // Check that a location-specific schedule still belongs
        // to an active professional-location assignment and location.
        if (availability.professionalLocationId) {
          const professionalLocation = await tx.professionalLocation.findUnique(
            {
              where: {
                id: availability.professionalLocationId,
              },
              select: {
                professionalId: true,
                isActive: true,
                location: {
                  select: {
                    isActive: true,
                  },
                },
              },
            },
          );

          if (
            !professionalLocation ||
            professionalLocation.professionalId !==
              availability.professionalId ||
            !professionalLocation.isActive ||
            !professionalLocation.location.isActive
          ) {
            return { kind: "location-unavailable" as const };
          }
        }

        // Build effective-date overlap conditions.
        const dateConditions = [];

        if (availability.effectiveUntil) {
          dateConditions.push({
            OR: [
              { effectiveFrom: null },
              {
                effectiveFrom: {
                  lte: availability.effectiveUntil,
                },
              },
            ],
          });
        }

        if (availability.effectiveFrom) {
          dateConditions.push({
            OR: [
              { effectiveUntil: null },
              {
                effectiveUntil: {
                  gte: availability.effectiveFrom,
                },
              },
            ],
          });
        }

        // Reject overlapping active schedules for the same professional
        // and day, regardless of location, scope or appointment mode.
        const overlappingSchedule = await tx.professionalAvailability.findFirst(
          {
            where: {
              id: { not: availability.id },
              professionalId: availability.professionalId,
              dayOfWeek: availability.dayOfWeek,
              isActive: true,
              startTime: {
                lt: availability.endTime,
              },
              endTime: {
                gt: availability.startTime,
              },
              AND: dateConditions,
            },
            select: {
              id: true,
            },
          },
        );

        if (overlappingSchedule) {
          return { kind: "overlap" as const };
        }

        const updatedAvailability = await tx.professionalAvailability.update({
          where: { id: availability.id },
          data: { isActive: true },
          select: { id: true },
        });

        // Record activation in the audit log.
        await tx.auditLog.create({
          data: {
            actorUserId: session.user.id,
            action: "PROFESSIONAL_AVAILABILITY_ACTIVATED",
            entityType: "ProfessionalAvailability",
            entityId: availability.id,
            previousValues: {
              isActive: false,
            },
            newValues: {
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

    if (result.kind === "already-active") {
      return {
        success: false,
        message: "This availability schedule is already active.",
      };
    }

    if (result.kind === "invalid-location-mode") {
      return {
        success: false,
        message:
          "Only in-person availability schedules can be assigned to a healthcare location.",
      };
    }

    if (result.kind === "professional-unavailable") {
      return {
        success: false,
        message:
          "The professional must have an approved profile and active operational status before this schedule can be activated.",
      };
    }

    if (result.kind === "location-unavailable") {
      return {
        success: false,
        message:
          "The assigned healthcare location or professional-location assignment is inactive or unavailable.",
      };
    }

    if (result.kind === "overlap") {
      return {
        success: false,
        message:
          "This schedule overlaps with another active schedule for the same professional and day. Schedules cannot overlap across locations or appointment modes.",
      };
    }

    revalidatePath("/admin/availability");

    return {
      success: true,
      message: "Availability schedule activated successfully.",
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

    console.error("Failed to activate availability schedule:", error);

    return {
      success: false,
      message: "Unable to activate the schedule. Please try again.",
    };
  }
}
