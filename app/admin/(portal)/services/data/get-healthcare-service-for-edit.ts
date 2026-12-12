import "server-only";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

export async function getHealthcareServiceForEdit(serviceId: string) {
  const session = await getAdminSession();

  if (!session) {
    return null;
  }

  const canUpdateServices = await hasAdminPermission({
    services: ["update"],
  });

  if (!canUpdateServices) {
    return null;
  }

  if (!serviceId || typeof serviceId !== "string") {
    return null;
  }

  const service = await prisma.healthcareService.findUnique({
    where: {
      id: serviceId,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      categoryId: true,
      image: true,
      shortDescription: true,
      description: true,
      defaultDurationMinutes: true,
      bufferMinutes: true,

      appointmentModes: {
        select: {
          mode: true,
        },
        orderBy: {
          mode: "asc",
        },
      },

      pricingType: true,
      priceAmount: true,
      preAppointmentInstructions: true,
      sortOrder: true,

      category: {
        select: {
          id: true,
          name: true,
          isActive: true,
        },
      },

      credentialRequirementGroups: {
        orderBy: {
          createdAt: "asc",
        },
        select: {
          id: true,
          name: true,
          description: true,
          matchMode: true,

          requirements: {
            orderBy: {
              createdAt: "asc",
            },
            select: {
              id: true,
              credentialType: true,
              credentialName: true,
              issuingBody: true,
            },
          },
        },
      },
    },
  });

  if (!service) {
    return null;
  }

  const publicUrl = process.env.R2_PUBLIC_URL?.replace(/\/$/, "");

  return {
    ...service,
    imageUrl:
      service.image && publicUrl ? `${publicUrl}/${service.image}` : null,
    appointmentModes: service.appointmentModes.map((item) => item.mode),
    priceAmount: service.priceAmount?.toString() ?? null,
  };
}
