import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getServiceCategoryOptions() {
  const canCreateServices = await hasAdminPermission({
    services: ["create"],
  });

  if (!canCreateServices) {
    return null;
  }

  return prisma.healthcareServiceCategory.findMany({
    where: {
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      isActive: true,
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
}
