import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getLocations() {
  const canReadLocations = await hasAdminPermission({
    locations: ["read"],
  });

  if (!canReadLocations) {
    return null;
  }
  
  const locations = await prisma.healthcareLocation.findMany({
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
        },
      },
    },

    orderBy: [{ name: "asc" }],
  });

  return locations;
}
