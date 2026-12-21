import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getAvailabilityExceptionEditData(id: string) {
  const canUpdate = await hasAdminPermission({
    availabilityExceptions: ["update"],
  });

  if (!canUpdate) {
    return null;
  }

  const exceptionId = typeof id === "string" ? id.trim() : "";

  if (!exceptionId || exceptionId.length > 100) {
    return null;
  }

  const [exception, professionals, locations] = await prisma.$transaction([
    prisma.availabilityException.findFirst({
      where: {
        id: exceptionId,
        status: "ACTIVE",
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

        professional: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            jobTitle: true,
            specialty: true,
          },
        },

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
    }),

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

  if (!exception) {
    return null;
  }

  return {
    exception,
    professionals,
    locations,
  };
}
