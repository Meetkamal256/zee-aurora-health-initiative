import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const rootDir = dirname(fileURLToPath(import.meta.url));

// Load the dedicated test environment.
const env = loadEnv("test", rootDir, "");

if (env.DATABASE_BRANCH !== "testing") {
  throw new Error("Vitest requires DATABASE_BRANCH=testing in .env.test.");
}

if (!env.DATABASE_URL || !env.DIRECT_URL) {
  throw new Error(
    "DATABASE_URL and DIRECT_URL must be configured in .env.test.",
  );
}

if (!env.NOTIFICATION_PAYLOAD_ENCRYPTION_KEY) {
  throw new Error(
    "NOTIFICATION_PAYLOAD_ENCRYPTION_KEY must be configured in .env.test.",
  );
}

if (!env.APP_URL) {
  throw new Error("APP_URL must be configured in .env.test.");
}

const pooledUrl = new URL(env.DATABASE_URL);
const directUrl = new URL(env.DIRECT_URL);

if (
  !pooledUrl.hostname.includes("-pooler") ||
  directUrl.hostname.includes("-pooler")
) {
  throw new Error(
    "Invalid test database connections. DATABASE_URL must be pooled and DIRECT_URL must be direct.",
  );
}

if (pooledUrl.hostname.replace("-pooler", "") !== directUrl.hostname) {
  throw new Error(
    "DATABASE_URL and DIRECT_URL must point to the same Neon endpoint.",
  );
}

// Make the testing credentials available before test modules are loaded.
process.env.DATABASE_URL = env.DATABASE_URL;
process.env.DIRECT_URL = env.DIRECT_URL;
process.env.NOTIFICATION_PAYLOAD_ENCRYPTION_KEY =
  env.NOTIFICATION_PAYLOAD_ENCRYPTION_KEY;
process.env.APP_URL = env.APP_URL;

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(rootDir, "."),
      "server-only": resolve(rootDir, "tests/mocks/server-only.ts"),
    },
    conditions: ["react-server"],
  },
  
  test: {
    environment: "node",
    
    // Run test files sequentially because integration tests share
    // records in the isolated Neon testing database.
    fileParallelism: false,
    
    // Allow database integration tests enough time to complete.
    testTimeout: 60_000,
    
    include: ["**/*.test.ts", "**/*.spec.ts"],
  },
});
