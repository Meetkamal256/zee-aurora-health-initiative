import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getHealthcareServices() {
  const canReadServices = await hasAdminPermission({
    services: ["read"],
  });
  
  if (!canReadServices) {
    return null;
  }
  
  const services = await prisma.healthcareService.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      shortDescription: true,
      image: true,
      defaultDurationMinutes: true,
      pricingType: true,
      priceAmount: true,
      currency: true,
      
      eligibilityStatus: true,
      eligibilityApprovedAt: true,
      eligibilityRejectedById: true,
      eligibilityRejectedAt: true,
      eligibilityRejectionReason: true,
      
      isActive: true,
      acceptsAppointments: true,
      sortOrder: true,
      createdAt: true,
      
      category: {
        select: {
          id: true,
          name: true,
          isActive: true,
        },
      },
      
      _count: {
        select: {
          professionals: true,
        },
      },
    },
    
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  
  return services.map((service) => ({
    ...service,
    priceAmount: service.priceAmount?.toString() ?? null,
  }));
}
