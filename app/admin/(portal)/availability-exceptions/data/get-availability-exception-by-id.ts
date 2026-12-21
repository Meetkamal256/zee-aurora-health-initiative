import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getAvailabilityExceptionById(id: string) {
  const canRead = await hasAdminPermission({
    availabilityExceptions: ["read"],
  });

  if (!canRead) {
    return null;
  }

  const exceptionId = typeof id === "string" ? id.trim() : "";

  if (!exceptionId || exceptionId.length > 100) {
    return null;
  }

  const exception = await prisma.availabilityException.findUnique({
    where: {
      id: exceptionId,
    },

    select: {
      id: true,
      professionalId: true,
      locationId: true,
      type: true,
      status: true,
      startAt: true,
      endAt: true,
      isAllDay: true,
      notes: true,
      createdAt: true,
      updatedAt: true,
      cancelledAt: true,

      professional: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
          specialty: true,
          email: true,
          phone: true,
        },
      },

      location: {
        select: {
          id: true,
          name: true,
          type: true,
          addressLine1: true,
          addressLine2: true,
          city: true,
          state: true,
          country: true,
          postalCode: true,
        },
      },

      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },

      cancelledBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  return exception;
}
