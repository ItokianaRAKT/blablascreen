import { lt, sql } from "drizzle-orm";
import { db } from "./db";
import { usage } from "./schema";

const WINDOW_MS = 3_600_000;
const MAX_IN_MEMORY = 10_000;

/** Requests per hour. An hour of Malagasy captions takes about 1000 transcriptions. */
const LIMITS = {
  transcribe: { guest: 600, trusted: 3_000 },
  summarize: { guest: 60, trusted: 300 },
  phrase: { guest: 60, trusted: 300 },
  // Only signed-in users can sync: guests come here to link the extension.
  sync: { guest: 60, trusted: 3_000 },
};

export type Limited = keyof typeof LIMITS;

const memory = new Map<string, { count: number; startedAt: number }>();

function countInMemory(key: string, now: number) {
  const old = memory.get(key);
  const next =
    old && old.startedAt > now - WINDOW_MS
      ? { ...old, count: old.count + 1 }
      : { count: 1, startedAt: now };
  memory.set(key, next);
  if (memory.size > MAX_IN_MEMORY) memory.delete(memory.keys().next().value!);
  return next;
}

/** Counts in one statement, so that requests at the same time are all counted. */
async function countInDatabase(database: NonNullable<typeof db>, key: string, now: number) {
  const isOver = sql`${usage.startedAt} <= ${now - WINDOW_MS}`;
  const [row] = await database
    .insert(usage)
    .values({ key, count: 1, startedAt: now })
    .onConflictDoUpdate({
      target: usage.key,
      set: {
        count: sql`case when ${isOver} then 1 else ${usage.count} + 1 end`,
        startedAt: sql`case when ${isOver} then ${now}::bigint else ${usage.startedAt} end`,
      },
    })
    .returning();
  // Now and then, forget the addresses that are gone.
  if (Math.random() < 0.01)
    await database.delete(usage).where(lt(usage.startedAt, now - WINDOW_MS));
  return row!;
}

/**
 * The address the request came from. The last one, because a client can write the others itself. An
 * IPv6 subscriber owns a whole /64 network, so only that part counts.
 */
export function readIp({ headers }: Request): string {
  const ip = headers
    .get("x-forwarded-for")
    ?.split(",")
    .at(-1)
    ?.trim()
    .replace(/^::ffff:/i, "");
  if (!ip?.includes(":")) return ip || "unknown";
  return [...ip.split("::")[0]!.split(":"), "0", "0", "0"].slice(0, 4).join(":");
}

/** Counts a request, and returns how many seconds to wait if there were too many. */
export async function limit(
  what: Limited,
  who: string,
  isTrusted: boolean,
): Promise<number | undefined> {
  const key = `${what}:${who}`;
  const now = Date.now();
  // Captions must go on when the database does not answer.
  const { count, startedAt } = db
    ? await countInDatabase(db, key, now).catch(() => countInMemory(key, now))
    : countInMemory(key, now);
  if (count <= LIMITS[what][isTrusted ? "trusted" : "guest"]) return undefined;
  return Math.ceil((startedAt + WINDOW_MS - now) / 1000);
}
