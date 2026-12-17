import "server-only";

import { prisma } from "@/lib/db/prisma";
import { hasAdminPermission } from "@/lib/auth/session";

export async function getAvailabilityProfessionals() {
  const canReadAvailability = await hasAdminPermission({
    availability: ["read"],
  });

  if (!canReadAvailability) {
    return null;
  }

  const professionals = await prisma.healthcareProfessional.findMany({
    where: {
      profileStatus: "APPROVED",
      operationalStatus: "ACTIVE",
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      jobTitle: true,
      specialty: true,
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  return professionals;
}
