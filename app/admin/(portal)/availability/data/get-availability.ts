import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getAvailability() {
  const canReadAvailability = await hasAdminPermission({
    availability: ["read"],
  });

  if (!canReadAvailability) {
    return null;
  }

  const availability = await prisma.professionalAvailability.findMany({
    select: {
      id: true,
      mode: true,
      dayOfWeek: true,
      startTime: true,
      endTime: true,
      effectiveFrom: true,
      effectiveUntil: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      professional: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
          specialty: true,
          operationalStatus: true,
          profileStatus: true,
        },
      },
      professionalLocation: {
        select: {
          id: true,
          isActive: true,
          location: {
            select: {
              id: true,
              name: true,
              type: true,
              city: true,
              state: true,
              country: true,
              isActive: true,
            },
          },
        },
      },
    },
    orderBy: [
      { professional: { lastName: "asc" } },
      { professional: { firstName: "asc" } },
      { dayOfWeek: "asc" },
      { startTime: "asc" },
    ],
  });

  return availability;
}
