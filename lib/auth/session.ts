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

type AdminRole = (typeof allowedAdminRoles)[number];

export async function getAdminSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  
  if (!session) {
    return null;
  }
  
  const role = session.user.role;
  
  if (!role || !allowedAdminRoles.includes(role as AdminRole)) {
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

/**
 * Checks permissions using a role obtained from an authenticated session.
 * This function must only be used on the server after authentication.
 */
export async function hasAdminPermissionForRole(
  role: AdminRole,
  permissions: Record<string, string[]>,
) {
  if (!allowedAdminRoles.includes(role)) {
    return false;
  }
  
  const result = await auth.api.userHasPermission({
    body: {
      role,
      permissions,
    },
  });
  
  return result.success;
}

/**
 * Authenticates the current administrator before checking permissions.
 * Retained for existing callers.
 */
export async function hasAdminPermission(
  permissions: Record<string, string[]>,
) {
  const session = await getAdminSession();
  
  if (!session) {
    return false;
  }
  
  return hasAdminPermissionForRole(session.user.role as AdminRole, permissions);
}
