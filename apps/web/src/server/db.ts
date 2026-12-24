import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { drizzle } from "drizzle-orm/neon-http";

// Node gives up on an address after 250 ms, too short to reach Neon from far away.
setDefaultAutoSelectFamilyAttemptTimeout(2_000);

const url = process.env.DATABASE_URL;

/** Undefined without a database: the app then works without accounts. */
export const db = url ? drizzle(url) : undefined;
