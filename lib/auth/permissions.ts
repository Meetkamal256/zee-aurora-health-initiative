import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc } from "better-auth/plugins/admin/access";

const statement = {
  ...defaultStatements,
  
  appointments: ["create", "read", "update", "cancel", "assign"],
  
  availability: ["read", "create", "update", "delete"],
  
  professionals: ["read", "create", "update", "delete"],
  
  services: ["read", "create", "update", "delete"],
  
  enquiries: ["read", "update", "delete"],
  
  content: ["read", "create", "update", "delete", "publish"],
  
  resources: ["read", "create", "update", "delete", "publish"],
  
  settings: ["read", "update"],
  
  auditLogs: ["read"],
} as const;

export const ac = createAccessControl(statement);

// Full access to all defined permissions.
export const superadmin = ac.newRole({
  ...adminAc.statements,
  
  appointments: statement.appointments,
  availability: statement.availability,
  professionals: statement.professionals,
  services: statement.services,
  enquiries: statement.enquiries,
  content: statement.content,
  resources: statement.resources,
  settings: statement.settings,
  auditLogs: statement.auditLogs,
});

// General administration, excluding unrestricted user administration.
export const admin = ac.newRole({
  user: ["list", "get", "create", "update"],
  session: ["list", "revoke"],
  
  appointments: statement.appointments,
  availability: statement.availability,
  professionals: statement.professionals,
  services: statement.services,
  enquiries: statement.enquiries,
  content: statement.content,
  resources: statement.resources,
  settings: ["read"],
  auditLogs: ["read"],
});

// Appointment operations.
export const appointmentManager = ac.newRole({
  appointments: statement.appointments,
  availability: statement.availability,
  professionals: ["read"],
  services: ["read"],
  enquiries: ["read", "update"],
});

// Website and educational content management.
export const contentManager = ac.newRole({
  content: statement.content,
  resources: statement.resources,
});

export const user = ac.newRole({});
