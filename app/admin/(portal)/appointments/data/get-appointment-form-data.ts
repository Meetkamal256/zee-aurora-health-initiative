import "server-only";

import { hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

export async function getAppointmentFormData() {
  const canCreateAppointment = await hasAdminPermission({
    appointments: ["create"],
  });

  if (!canCreateAppointment) {
    return null;
  }

  const [services, locations] = await Promise.all([
    prisma.healthcareService.findMany({
      where: {
        isActive: true,
        eligibilityStatus: "APPROVED",
        acceptsAppointments: true,
        appointmentModes: {
          some: {},
        },
      },
      select: {
        id: true,
        name: true,
        defaultDurationMinutes: true,
        bufferMinutes: true,
        preAppointmentInstructions: true,
        pricingType: true,
        priceAmount: true,
        currency: true,
        appointmentModes: {
          select: {
            mode: true,
          },
          orderBy: {
            mode: "asc",
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    }),

    prisma.healthcareLocation.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        type: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        country: true,
      },
      orderBy: [{ name: "asc" }],
    }),
  ]);

  return {
    services,
    locations,
  };
}
