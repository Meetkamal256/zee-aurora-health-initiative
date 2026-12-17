import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getAvailabilityById(id: string) {
  const canReadAvailability = await hasAdminPermission({
    availability: ["read"],
  });

  if (!canReadAvailability) {
    return null;
  }

  const availability = await prisma.professionalAvailability.findUnique({
    where: {
      id,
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
      professional: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          jobTitle: true,
          specialty: true,
          profileStatus: true,
          operationalStatus: true,
        },
      },
    },
  });

  return availability;
}
