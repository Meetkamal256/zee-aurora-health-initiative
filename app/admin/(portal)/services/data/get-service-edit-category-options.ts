import "server-only";

import { getAdminSession, hasAdminPermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

export async function getServiceEditCategoryOptions(currentCategoryId: string) {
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

  return prisma.healthcareServiceCategory.findMany({
    where: {
      OR: [{ isActive: true }, { id: currentCategoryId }],
    },
    select: {
      id: true,
      name: true,
      isActive: true,
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
}
