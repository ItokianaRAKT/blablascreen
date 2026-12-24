import { existsSync } from "node:fs";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { defineConfig } from "drizzle-kit";

// Unlike Next.js, drizzle-kit does not read this file by itself.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// As in src/server/db.ts: Node's 250 ms are too short to reach Neon from far away.
setDefaultAutoSelectFamilyAttemptTimeout(2_000);

// Neon advises against migrating through its pooler.
const { DATABASE_URL_UNPOOLED, DATABASE_URL } = process.env;

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: DATABASE_URL_UNPOOLED || DATABASE_URL || "" },
});
