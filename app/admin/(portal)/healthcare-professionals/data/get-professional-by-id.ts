import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getProfessionalById(id: string) {
  const canReadProfessionals = await hasAdminPermission({
    professionals: ["read"],
  });

  if (!canReadProfessionals) {
    return null;
  }

  const professional = await prisma.healthcareProfessional.findUnique({
    where: { id },
    include: {
      credentials: {
        orderBy: { createdAt: "desc" },
        include: {
          documents: {
            orderBy: { createdAt: "desc" },
            include: {
              uploadedBy: {
                select: {
                  id: true,
                  name: true,
                },
              },
              reviewedBy: {
                select: {
                  id: true,
                  name: true,
                },
              },
              reviews: {
                orderBy: { createdAt: "desc" },
                include: {
                  reviewer: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                },
              },
            },
          },
          verifications: {
            orderBy: { createdAt: "desc" },
            include: {
              reviewedBy: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      },
      services: {
        include: {
          service: {
            select: {
              id: true,
              name: true,
              slug: true,
              isActive: true,
              acceptsAppointments: true,
            },
          },
          modes: true,
        },
        orderBy: { createdAt: "desc" },
      },
      locations: {
        include: {
          location: true,
        },
        orderBy: { createdAt: "desc" },
      },
      availability: {
        include: {
          professionalLocation: {
            include: {
              location: true,
            },
          },
        },
        orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      },
      availabilityExceptions: {
        orderBy: { startAt: "desc" },
      },
    },
  });

  if (!professional) {
    return null;
  }

  const publicUrl = process.env.R2_PUBLIC_URL?.replace(/\/$/, "");

  return {
    ...professional,
    image:
      professional.image && !professional.image.startsWith("http")
        ? publicUrl
          ? `${publicUrl}/${professional.image.replace(/^\/+/, "")}`
          : null
        : professional.image,
  };
}
