import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

async function testPrismaConnection() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not defined.");
  }

  const adapter = new PrismaPg({
    connectionString,
  });

  const prisma = new PrismaClient({
    adapter,
  });

  try {
    await prisma.$connect();

    const result = await prisma.$queryRaw`
      SELECT NOW() AS current_time,
             current_database() AS database_name
    `;

    console.log("Prisma connection successful!");
    console.log("Query result:", result);
  } catch (error) {
    console.error("Prisma connection failed:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

testPrismaConnection();
