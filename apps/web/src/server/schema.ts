import type { Session } from "@blablascreen/ai-core";
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { CustomPhrase } from "../lib/storage";

const times = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// The first five tables are read by Better Auth, which finds each field by its name here.

export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text(),
  ...times(),
});

const userId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

/** A signed-in browser, not a conversation. */
export const session = pgTable(
  "session",
  {
    id: text().primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text().notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: userId(),
    ...times(),
  },
  (table) => [index().on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text().primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: userId(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text(),
    password: text(),
    ...times(),
  },
  (table) => [index().on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...times(),
  },
  (table) => [index().on(table.identifier)],
);

/** Sign-in attempts. */
export const rateLimit = pgTable("rate_limit", {
  id: text().primaryKey(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/** Requests to our own API. Apart from `rateLimit`, whose rows Better Auth erases after a while. */
export const usage = pgTable("usage", {
  key: text().primaryKey(),
  count: integer().notNull(),
  startedAt: bigint("started_at", { mode: "number" }).notNull(),
});

/** What users save, in the same shape as in the browser. */
const saved = <T, Name extends string>(name: Name) =>
  pgTable(
    name,
    {
      userId: userId(),
      /** Made by the browser, so it is only unique for one user. */
      id: text().notNull(),
      /** Null once deleted: the row stays, to tell the user's other devices. */
      data: jsonb().$type<T>(),
      /** When the user changed it, by the clock of their device. The latest change wins. */
      updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
      /** When it came here, by our clock. */
      syncedAt: bigint("synced_at", { mode: "number" }).notNull(),
    },
    (table) => [
      primaryKey({ columns: [table.userId, table.id] }),
      index().on(table.userId, table.syncedAt),
    ],
  );

/** Saved conversations. Not to be confused with `session`. */
export const sessions = saved<Session, "sessions">("sessions");
export const quickPhrases = saved<CustomPhrase, "quick_phrases">("quick_phrases");
