import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

import {
  ac,
  superadmin,
  admin,
  appointmentManager,
  contentManager,
  user,
} from "@/lib/auth/permissions";

export const authClient = createAuthClient({
  plugins: [
    adminClient({
      ac,
      roles: {
        superadmin,
        admin,
        appointmentManager,
        contentManager,
        user,
      },
    }),
  ],
});
