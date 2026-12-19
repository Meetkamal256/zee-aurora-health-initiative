  import { createAccessControl } from "better-auth/plugins/access";
  import { defaultStatements } from "better-auth/plugins/admin/access";

  const statement = {
    ...defaultStatements,
    
    appointments: [
      "create",
      "read",
      "update",
      "cancel",
      "assign",
      "void",
      "export",
    ],

    availability: ["read", "create", "update", "deactivate"],

    professionals: [
      "read",
      "create",
      "update",
      "deactivate",
      "manageServices",
      "manageLocations",
    ],

    credentials: [
      "read",
      "create",
      "update",
      "upload",
      "reviewDocuments",
      "verify",
    ],

    locations: ["read", "create", "update", "deactivate"],

    services: [
      "read",
      "create",
      "update",
      "deactivate",
      "review",
      "manageRequirements",
      "manageModes",
      "managePricing",
      "manageAppointmentAcceptance",
    ],

    enquiries: ["read", "update", "assign", "close", "markSpam", "export"],

    training: [
      "read",
      "create",
      "update",
      "manageRegistrations",
      "manageAttendance",
      "manageWaitlist",
      "cancelSessions",
      "export",
    ],

    content: [
      "read",
      "create",
      "update",
      "submitForReview",
      "approve",
      "publish",
      "archive",
    ],

    resources: [
      "read",
      "create",
      "update",
      "submitForReview",
      "approve",
      "publish",
      "archive",
    ],

    media: ["read", "upload", "update", "deactivate"],

    tasks: ["read", "create", "update", "assign", "complete", "cancel"],

    settings: ["read", "update"],

    auditLogs: ["read", "export"],

    reports: ["read", "export"],
  } as const;

  export const ac = createAccessControl(statement);

  export const superadmin = ac.newRole({
    user: ["list", "get", "set-role", "update"],
    session: ["list", "revoke"],

    appointments: statement.appointments,
    availability: statement.availability,
    professionals: statement.professionals,
    credentials: statement.credentials,
    locations: statement.locations,
    services: statement.services,
    enquiries: statement.enquiries,
    training: statement.training,
    content: statement.content,
    resources: statement.resources,
    media: statement.media,
    tasks: statement.tasks,
    settings: statement.settings,
    auditLogs: statement.auditLogs,
    reports: statement.reports,
  });

  export const admin = ac.newRole({
    user: ["list", "get"],
    session: ["list", "revoke"],

    appointments: statement.appointments,
    availability: statement.availability,
    professionals: statement.professionals,
    credentials: statement.credentials,
    locations: statement.locations,
    services: statement.services,
    enquiries: statement.enquiries,
    training: statement.training,
    content: statement.content,
    resources: statement.resources,
    media: statement.media,
    tasks: statement.tasks,
    settings: ["read"],
    auditLogs: ["read"],
    reports: ["read", "export"],
  });

  export const appointmentManager = ac.newRole({
    appointments: ["create", "read", "update", "cancel", "assign"],

    availability: statement.availability,

    professionals: ["read"],
    locations: ["read"],
    services: ["read"],

    enquiries: ["read", "update", "assign", "close"],

    training: [
      "read",
      "manageRegistrations",
      "manageAttendance",
      "manageWaitlist",
    ],

    tasks: ["read", "create", "update", "complete"],
  });

  export const contentManager = ac.newRole({
    content: statement.content,
    resources: statement.resources,
    
    media: ["read", "upload", "update"],

    tasks: ["read", "create", "update", "complete"],
  });
  
  export const user = ac.newRole({});
