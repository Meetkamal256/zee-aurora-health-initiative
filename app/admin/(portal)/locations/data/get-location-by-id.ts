import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getLocationById(id: string) {
  const canReadLocations = await hasAdminPermission({
    locations: ["read"],
  });

  if (!canReadLocations) {
    return null;
  }
  
  const location = await prisma.healthcareLocation.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      type: true,
      addressLine1: true,
      addressLine2: true,
      city: true,
      state: true,
      country: true,
      postalCode: true,
      latitude: true,
      longitude: true,
      phone: true,
      email: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,

      _count: {
        select: {
          professionals: true,
          appointments: true,
          trainingSessions: true,
          availabilityExceptions: true,
          appointmentProposals: true,
        },
      },
    },
  });

  return location;
}
