import type { Message, Session } from "@blablascreen/ai-core";
import { and, asc, eq, gte, isNotNull, lte } from "drizzle-orm";
import { CATEGORIES, type Category } from "../lib/phrases";
import type { CustomPhrase } from "../lib/storage";
import { readUserId } from "./auth";
import { db } from "./db";
import {
  failure,
  isBadInput,
  preflight,
  readJson,
  readLanguage,
  readList,
  readNumber,
  readText,
  respond,
  tooMany,
} from "./http";
import { limit } from "./rate-limit";
import type { quickPhrases, sessions } from "./schema";

const PAGE_SIZE = 25;
const MAX_ITEM_LENGTH = 1_000_000;
const MAX_ID_LENGTH = 100;
/** A write may only be visible a little after its date, so the next sync looks back that much. */
const OVERLAP_MS = 10_000;

/** What a browser gets when it asks for the changes. */
export interface SavedPage<T> {
  /** Whose data it is, because the browser may have changed users in the meantime. */
  userId: string;
  items: (T & { updatedAt: number })[];
  deleted: string[];
  /** To send as `since` next time. */
  cursor: number;
  hasMore: boolean;
}

type Body = Record<string, unknown>;

export function readSession(body: Body): Session {
  const { durationSeconds } = body;
  return {
    id: readText(body.id, "id"),
    createdAt: readNumber(body.createdAt, "createdAt"),
    ...(durationSeconds != null && {
      durationSeconds: readNumber(durationSeconds, "durationSeconds"),
    }),
    languages: readList(body.languages, "languages", readLanguage),
    title: readText(body.title, "title"),
    messages: readList(body.messages, "messages", (value): Message => {
      const { speaker, text, at } = (value ?? {}) as Body;
      if (speaker !== "me" && speaker !== "other") throw new TypeError("Unknown speaker");
      return {
        speaker,
        text: readText(text, "text"),
        ...(at != null && { at: readNumber(at, "at") }),
      };
    }),
    bullets: readList(body.bullets, "bullets", (bullet) => readText(bullet, "bullets")),
    keywords: readList(body.keywords, "keywords", (keyword) => readText(keyword, "keywords")),
  };
}

export function readPhrase(body: Body): CustomPhrase {
  const category = body.category as Category;
  if (!CATEGORIES.includes(category)) throw new TypeError("Unknown category");
  return {
    id: readText(body.id, "id"),
    createdAt: readNumber(body.createdAt, "createdAt"),
    language: readLanguage(body.language),
    category,
    text: readText(body.text, "text"),
  };
}

function readId(id: unknown): string {
  const text = readText(id, "id");
  if (!text || text.length > MAX_ID_LENGTH) throw new RangeError("Bad id");
  return text;
}

/** The routes that keep one kind of data in the user's account. */
export function savedRoutes<T extends { id: string }>(
  table: typeof sessions | typeof quickPhrases,
  read: (body: Body) => T,
) {
  /** Runs a task for the signed-in user. */
  const forUser =
    (
      task: (database: NonNullable<typeof db>, userId: string, request: Request) => Promise<object>,
    ) =>
    (request: Request) =>
      respond(request, async () => {
        try {
          const userId = await readUserId(request);
          if (!db || !userId) return failure(401, "Sign in first");
          const wait = await limit("sync", `user:${userId}`, true);
          if (wait) return tooMany(wait);
          return Response.json(await task(db, userId, request));
        } catch (error) {
          if (isBadInput(error)) return failure(400, error.message);
          // Only the name: the message quotes the query, and so the conversation.
          console.error("Sync failed:", error instanceof Error ? error.name : "unknown error");
          return failure(500, "The data could not be read or saved");
        }
      });

  /** Writes a version, unless a later one or a deletion is already there. */
  async function write(
    database: NonNullable<typeof db>,
    row: { userId: string; id: string; updatedAt: number; data: T | null },
  ) {
    const version = {
      updatedAt: row.updatedAt,
      syncedAt: Date.now(),
      // Each table only gets its own kind of data, from its own `read`.
      data: row.data as never,
    };
    await database
      .insert(table)
      .values({ ...row, ...version })
      .onConflictDoUpdate({
        target: [table.userId, table.id],
        set: version,
        setWhere: and(
          isNotNull(table.data),
          // A deletion always wins.
          row.data ? lte(table.updatedAt, row.updatedAt) : undefined,
        ),
      });
    return {};
  }

  return {
    OPTIONS: preflight,

    /** What changed since `since`, the oldest first, in pages. */
    GET: forUser(async (database, userId, request): Promise<SavedPage<T>> => {
      const since = Number(new URL(request.url).searchParams.get("since") ?? 0);
      if (!Number.isSafeInteger(since)) throw new RangeError('Expected "since" to be a date');
      const now = Date.now();
      const rows = await database
        .select()
        .from(table)
        .where(and(eq(table.userId, userId), gte(table.syncedAt, since)))
        .orderBy(asc(table.syncedAt), asc(table.id))
        .limit(PAGE_SIZE);
      const last = rows.at(-1)?.syncedAt ?? since;
      const hasMore = rows.length === PAGE_SIZE && last > since;
      return {
        userId,
        items: rows.flatMap(({ data, updatedAt }) =>
          data ? [{ ...(data as unknown as T), updatedAt }] : [],
        ),
        deleted: rows.filter(({ data }) => !data).map(({ id }) => id),
        cursor: hasMore ? last : Math.max(since, now - OVERLAP_MS),
        hasMore,
      };
    }),

    /** JSON: one item, with `updatedAt`. */
    POST: forUser(async (database, userId, request) => {
      const body = await readJson(request);
      const data = read(body);
      const id = readId(data.id);
      if (JSON.stringify(data).length > MAX_ITEM_LENGTH) throw new RangeError("Item is too large");
      return write(database, {
        userId,
        id,
        updatedAt: Math.trunc(readNumber(body.updatedAt, "updatedAt")),
        data,
      });
    }),

    /** The `id` is in the address. */
    DELETE: forUser(async (database, userId, request) => {
      const id = readId(new URL(request.url).searchParams.get("id"));
      return write(database, { userId, id, updatedAt: Date.now(), data: null });
    }),
  };
}
