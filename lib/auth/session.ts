import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

const allowedAdminRoles = [
  "superadmin",
  "admin",
  "appointmentManager",
  "contentManager",
] as const;

export async function getAdminSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return null;
  }

  const role = session.user.role;

  if (!allowedAdminRoles.includes(role as (typeof allowedAdminRoles)[number])) {
    return null;
  }

  return session;
}

export async function requireAdminSession() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/admin/login");
  }

  return session;
}

export async function hasAdminPermission(
  permissions: Record<string, string[]>,
) {
  const session = await getAdminSession();

  if (!session) {
    return false;
  }

  const result = await auth.api.userHasPermission({
    headers: await headers(),
    body: {
      permissions,
    },
  });

  return result.success;
}
