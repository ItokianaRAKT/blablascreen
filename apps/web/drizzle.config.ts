import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// Unlike Next.js, drizzle-kit does not read this file by itself.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
