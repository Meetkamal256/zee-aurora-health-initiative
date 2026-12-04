import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getProfessionals() {
  const canReadProfessionals = await hasAdminPermission({
    professionals: ["read"],
  });
  
  if (!canReadProfessionals) {
    return null;
  }
  
  const professionals = await prisma.healthcareProfessional.findMany({
    select: {
      id: true,
      firstName: true,
      lastName: true,
      jobTitle: true,
      specialty: true,
      image: true,
      profileStatus: true,
      operationalStatus: true,
      showOnWebsite: true,
      createdAt: true,
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
  
  return professionals;
}
