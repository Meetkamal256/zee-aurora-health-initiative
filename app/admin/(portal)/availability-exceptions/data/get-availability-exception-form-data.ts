import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getAvailabilityExceptionFormData() {
  const canCreate = await hasAdminPermission({
    availabilityExceptions: ["create"],
  });

  if (!canCreate) {
    return null;
  }
  
  const [professionals, locations] = await Promise.all([
    prisma.healthcareProfessional.findMany({
      where: {
        profileStatus: "APPROVED",
        operationalStatus: "ACTIVE",
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        jobTitle: true,
        specialty: true,
        locations: {
          where: {
            isActive: true,
            location: {
              isActive: true,
            },
          },
          select: {
            id: true,
            location: {
              select: {
                id: true,
                name: true,
                type: true,
                city: true,
                state: true,
                country: true,
              },
            },
          },
          orderBy: {
            location: {
              name: "asc",
            },
          },
        },
      },
      orderBy: [
        {
          firstName: "asc",
        },
        {
          lastName: "asc",
        },
      ],
    }),

    prisma.healthcareLocation.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        type: true,
        city: true,
        state: true,
        country: true,
      },
      orderBy: {
        name: "asc",
      },
    }),
  ]);

  return {
    professionals,
    locations,
  };
}
