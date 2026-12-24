import { drizzle } from "drizzle-orm/neon-http";

const url = process.env.DATABASE_URL;

/** Undefined without a database: the app then works without accounts. */
export const db = url ? drizzle(url) : undefined;
