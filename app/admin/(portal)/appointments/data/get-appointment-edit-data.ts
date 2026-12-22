import "server-only";

import { hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

const EDITABLE_STATUSES = ["REQUESTED", "UNDER_REVIEW"] as const;

export async function getAppointmentEditData(appointmentId: string) {
  const canUpdateAppointment = await hasAdminPermission({
    appointments: ["update"],
  });
  
  if (!canUpdateAppointment) {
    return null;
  }
  
  const appointment = await prisma.appointment.findUnique({
    where: {
      id: appointmentId,
    },
    select: {
      id: true,
      reference: true,
      status: true,
      source: true,
      patientName: true,
      patientEmail: true,
      patientPhone: true,
      contactType: true,
      contactName: true,
      contactEmail: true,
      contactPhone: true,
      serviceId: true,
      mode: true,
      locationId: true,
      preferredStartAt: true,
      preferredEndAt: true,
      requestNotes: true,
    },
  });
  
  if (
    !appointment ||
    !EDITABLE_STATUSES.includes(
      appointment.status as (typeof EDITABLE_STATUSES)[number],
    )
  ) {
    return null;
  }
  
  const [services, locations] = await Promise.all([
    prisma.healthcareService.findMany({
      where: {
        OR: [
          {
            isActive: true,
            eligibilityStatus: "APPROVED",
            acceptsAppointments: true,
            appointmentModes: {
              some: {},
            },
          },
          {
            id: appointment.serviceId,
          },
        ],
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
        isActive: true,
        eligibilityStatus: true,
        acceptsAppointments: true,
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
        OR: [
          {
            isActive: true,
          },
          {
            id: appointment.locationId ?? undefined,
          },
        ],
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
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
    }),
  ]);
  
  return {
    appointment,
    services,
    locations,
  };
}
