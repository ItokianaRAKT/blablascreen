import type { Session } from "@blablascreen/ai-core";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";

const database = vi.hoisted(() => {
  process.env.BETTER_AUTH_SECRET = "a-secret-only-for-tests-0123456789";
  process.env.BETTER_AUTH_URL = "http://localhost:3000";
  return import("./test-db").then(({ createTestDb }) => createTestDb());
});
vi.mock("./db", async () => ({ db: await database }));

import { count } from "drizzle-orm";
import * as accountRoute from "../../app/api/user/account/route";
import * as authRoute from "../../app/api/auth/[...all]/route";
import * as linkRoute from "../../app/api/user/link/route";
import * as phrasesRoute from "../../app/api/user/phrases/route";
import * as sessionsRoute from "../../app/api/user/sessions/route";
import * as tables from "./schema";

const BASE = "http://localhost:3000/api";
const request = (method: string, path: string, headers: HeadersInit, body?: object) =>
  new Request(`${BASE}/${path}`, { method, headers, body: body && JSON.stringify(body) });

const session = (id: string, title = ""): Session => ({
  id,
  createdAt: 1,
  languages: ["fr"],
  title,
  messages: [{ speaker: "other", text: "Bonjour", at: 2 }],
  bullets: [],
  keywords: [],
});

async function signUp(name: string) {
  const response = await authRoute.POST(
    request(
      "POST",
      "auth/sign-up/email",
      { "content-type": "application/json", origin: "http://localhost:3000" },
      { name, email: `${name}@example.com`, password: "correct horse" },
    ),
  );
  const cookie = response.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  return { cookie };
}

const list = async (user: HeadersInit, since = 0) =>
  (await sessionsRoute.GET(request("GET", `user/sessions?since=${since}`, user))).json();
const add = async (user: HeadersInit, item: object) =>
  (await sessionsRoute.POST(request("POST", "user/sessions", user, item))).status;

let soa: { cookie: string };
let hery: { cookie: string };
beforeAll(async () => {
  [soa, hery] = await Promise.all([signUp("soa"), signUp("hery")]);
}, 60_000);
beforeEach(() => void vi.useFakeTimers({ now: Date.now(), toFake: ["Date"] }));
afterEach(() => void vi.useRealTimers());

it("refuses guests", async () => {
  expect((await sessionsRoute.GET(request("GET", "user/sessions", {}))).status).toBe(401);
  expect(await add({}, { ...session("a"), updatedAt: 1 })).toBe(401);
  expect((await sessionsRoute.DELETE(request("DELETE", "user/sessions?id=a", {}))).status).toBe(
    401,
  );
});

it("keeps the latest version, and never brings back what was deleted", async () => {
  expect(await add(soa, { ...session("a", "Second"), updatedAt: 20 })).toBe(200);
  expect(await add(soa, { ...session("a", "First"), updatedAt: 10 })).toBe(200);
  expect((await list(soa)).items).toEqual([{ ...session("a", "Second"), updatedAt: 20 }]);

  const deleted = await sessionsRoute.DELETE(request("DELETE", "user/sessions?id=a", soa));
  expect(deleted.status).toBe(200);
  await add(soa, { ...session("a", "Third"), updatedAt: Date.now() + 1000 });
  expect(await list(soa)).toMatchObject({ items: [], deleted: ["a"] });
});

it("keeps the data of each user apart, even under the same id", async () => {
  await add(soa, { ...session("same", "Soa"), updatedAt: 1 });
  await add(hery, { ...session("same", "Hery"), updatedAt: 2 });
  await sessionsRoute.DELETE(request("DELETE", "user/sessions?id=same", soa));
  const { items, deleted } = await list(hery);
  expect(items.map(({ title }: Session) => title)).toEqual(["Hery"]);
  expect(deleted).toEqual([]);
});

it("gives every change once, page after page", async () => {
  const user = await signUp("lova");
  for (let i = 0; i < 30; i++) {
    vi.setSystemTime(Date.now() + 1);
    await add(user, { ...session(`s${i}`), updatedAt: 1 });
  }
  vi.setSystemTime(Date.now() + 60_000);
  const first = await list(user);
  expect(first).toMatchObject({ hasMore: true });
  const second = await list(user, first.cursor);
  expect(second.hasMore).toBe(false);
  const ids = [...first.items, ...second.items].map(({ id }: Session) => id);
  expect(new Set(ids).size).toBe(30);
  expect((await list(user, second.cursor)).items).toEqual([]);
});

it("checks what it saves", async () => {
  const good = { ...session("b"), updatedAt: 1 };
  const bad = [
    { ...good, id: "" },
    { ...good, id: "x".repeat(101) },
    { ...good, updatedAt: "now" },
    { ...good, languages: ["en"] },
    { ...good, messages: [null] },
    { ...good, title: "x".repeat(1_000_001) },
  ];
  for (const item of bad) expect(await add(soa, item)).toBe(400);
  const phrase = { id: "p", createdAt: 1, language: "mg", text: "Salama", updatedAt: 1 };
  const save = (category: string) =>
    phrasesRoute.POST(request("POST", "user/phrases", soa, { ...phrase, category }));
  expect((await save("Autre")).status).toBe(400);
  expect((await save("Urgence")).status).toBe(200);
});

it("links the extension with a code that works once", async () => {
  const code = await authRoute.GET(request("GET", "auth/one-time-token/generate", soa));
  const { token: oneTime } = await code.json();
  const extension = { origin: "chrome-extension://abc", "sec-fetch-site": "cross-site" };
  const link = () => linkRoute.POST(request("POST", "user/link", extension, { code: oneTime }));

  const linked = await link();
  expect(linked.headers.get("access-control-allow-origin")).toBe(extension.origin);
  const { token, email } = await linked.json();
  expect(email).toBe("soa@example.com");
  expect((await link()).status).toBe(400);

  const asExtension = { ...extension, authorization: `Bearer ${token}` };
  expect(await add(asExtension, { ...session("tab", "Onglet"), updatedAt: 1 })).toBe(200);
  const titles = (await list(soa)).items.map(({ title }: Session) => title);
  expect(titles).toContain("Onglet");

  // A token that was tampered with, or without its signature, opens nothing.
  const forged = { authorization: `Bearer ${token.split(".")[0]}` };
  expect((await sessionsRoute.GET(request("GET", "user/sessions", forged))).status).toBe(401);

  await authRoute.POST(
    request(
      "POST",
      "auth/sign-out",
      {
        ...soa,
        origin: "http://localhost:3000",
        "content-type": "application/json",
      },
      {},
    ),
  );
  expect(await add(asExtension, { ...session("late"), updatedAt: 1 })).toBe(401);
});

it("erases an account with all its data, and nothing of the others", async () => {
  const remove = (headers: HeadersInit) =>
    accountRoute.DELETE(request("DELETE", "user/account", headers));
  const { user, session: signIn, account, verification, usage, sessions, quickPhrases } = tables;
  const erased = { user, signIn, account, verification, usage, sessions, quickPhrases };
  const countRows = async () => {
    const db = await database;
    const counts: Record<string, number> = {};
    for (const [name, table] of Object.entries(erased)) {
      counts[name] = (await db.select({ rows: count() }).from(table))[0]!.rows;
    }
    return counts;
  };

  await add(hery, { ...session("kept"), updatedAt: 1 });
  const before = await countRows();
  const noro = await signUp("noro");
  await add(noro, { ...session("gone"), updatedAt: 1 });
  const phrase = { id: "p", createdAt: 1, language: "fr", category: "Travail", text: "Oui" };
  await phrasesRoute.POST(request("POST", "user/phrases", noro, { ...phrase, updatedAt: 1 }));
  await authRoute.GET(request("GET", "auth/one-time-token/generate", noro));
  // Every table has something of this user, or the test would prove nothing.
  const during = await countRows();
  for (const name of Object.keys(erased)) expect(during[name], name).toBeGreaterThan(before[name]!);

  expect((await remove({})).status).toBe(401);
  expect((await remove({ ...noro, "sec-fetch-site": "cross-site" })).status).toBe(403);
  expect(await countRows()).toEqual(during);

  expect((await remove(noro)).status).toBe(200);
  expect(await countRows()).toEqual(before);
  expect((await remove(noro)).status).toBe(401);
  expect(await add(noro, { ...session("late"), updatedAt: 1 })).toBe(401);
  // The same address can start again, with nothing in it.
  expect(await list(await signUp("noro"))).toMatchObject({ items: [], deleted: [] });
});
