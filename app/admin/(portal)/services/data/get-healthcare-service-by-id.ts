import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getHealthcareServiceById(serviceId: string) {
  const canUpdateServices = await hasAdminPermission({
    services: ["update"],
  });
  
  if (!canUpdateServices) {
    return null;
  }
  
  const service = await prisma.healthcareService.findUnique({
    where: {
      id: serviceId,
    },
    select: {
      id: true,
      categoryId: true,
      name: true,
      slug: true,
      shortDescription: true,
      description: true,
      defaultDurationMinutes: true,
      bufferMinutes: true,
      preAppointmentInstructions: true,
      pricingType: true,
      priceAmount: true,
      currency: true,
      sortOrder: true,
      
      category: {
        select: {
          id: true,
          name: true,
          isActive: true,
        },
      },
      
      appointmentModes: {
        select: {
          mode: true,
        },
      },
    },
  });
  
  if (!service) {
    return null;
  }
  
  return {
    ...service,
    priceAmount: service.priceAmount?.toString() ?? null,
    appointmentModes: service.appointmentModes.map(
      (appointmentMode) => appointmentMode.mode,
    ),
  };
}
