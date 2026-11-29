import { prismaAdapter } from "better-auth/adapters/prisma";
import { betterAuth } from "better-auth";
import { admin as adminPlugin } from "better-auth/plugins";

import {
  ac,
  superadmin,
  admin,
  appointmentManager,
  contentManager,
  user,
} from "./auth/permissions";

import { prisma } from "./db/prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  
  plugins: [
    adminPlugin({
      ac,
      roles: {
        superadmin,
        admin,
        appointmentManager,
        contentManager,
        user,
      },
      adminRoles: ["superadmin", "admin"],
      defaultRole: "user",
    }),
  ],
});
