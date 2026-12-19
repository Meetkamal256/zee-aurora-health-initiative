// import "server-only";
// import dns from "node:dns";

// import { Pool } from "pg";
// import { PrismaPg } from "@prisma/adapter-pg";
// import { PrismaClient } from "../../generated/prisma/client";

// // Prefer IPv4 on Ubuntu to prevent IPv6 routing ETIMEDOUT errors
// dns.setDefaultResultOrder("ipv4first");

// const globalForPrisma = globalThis as unknown as {
//   prisma: PrismaClient | undefined;
//   pool: Pool | undefined;
// };

// function createPrismaClient() {
//   const connectionString = process.env.DATABASE_URL;
  
//   if (!connectionString) {
//     throw new Error("DATABASE_URL is not defined in environment variables.");
//   }
  
//   const pool =
//     globalForPrisma.pool ??
//     new Pool({
//       connectionString,
//       max: 10,
//       connectionTimeoutMillis: 30_000,
//       idleTimeoutMillis: 10_000,
//       keepAlive: true,
//       keepAliveInitialDelayMillis: 10_000,
//     });
  
//   if (process.env.NODE_ENV !== "production") {
//     globalForPrisma.pool = pool;
//   }
  
//   const adapter = new PrismaPg(pool);
  
//   return new PrismaClient({
//     adapter,
//   });
// }

// export const prisma = globalForPrisma.prisma ?? createPrismaClient();

// if (process.env.NODE_ENV !== "production") {
//   globalForPrisma.prisma = prisma;
// }

import "server-only";
import dns from "node:dns";

import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../../generated/prisma/client";
import ws from "ws";

// Prefer IPv4 on Ubuntu to prevent IPv6 routing ETIMEDOUT errors
dns.setDefaultResultOrder("ipv4first");

// Required for Node.js environments (localhost) to route queries over WebSockets (port 443)
neonConfig.webSocketConstructor = ws;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not defined in environment variables.");
  }

  const adapter = new PrismaNeon({ connectionString });

  return new PrismaClient({
    adapter,
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

