import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getServiceCategories() {
  const canReadServices = await hasAdminPermission({
    services: ["read"],
  });
  
  if (!canReadServices) {
    return null;
  }
  
  const categories = await prisma.healthcareServiceCategory.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      image: true,
      isActive: true,
      sortOrder: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          services: true,
        },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  
  return categories;
}
