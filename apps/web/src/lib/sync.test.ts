import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readAccount, writeAccount } from "./account";
import type { Saved, Store } from "./storage";
import { forgetAccount, isToSend, merge, startSync } from "./sync";

// Node has no IndexedDB.
const saved = vi.hoisted(() => ({
  sessions: new Map<string, Saved>(),
  phrases: new Map<string, Saved>(),
}));
vi.mock("./storage", () => ({
  tellSaved: () => {},
  listAll: async (name: Store) => [...saved[name].values()],
  change: async (name: Store, id: string, next: (old?: Saved) => Saved | null | undefined) => {
    const item = next(saved[name].get(id));
    if (item) saved[name].set(id, item);
    else if (item === null) saved[name].delete(id);
  },
}));

beforeEach(() => {
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => void storage.set(key, value),
    removeItem: (key: string) => void storage.delete(key),
  });
  saved.sessions.clear();
  saved.phrases.clear();
});
afterEach(() => vi.unstubAllGlobals());

const remote = { id: "a", createdAt: 1, updatedAt: 10 };
const received = { ...remote, ownerId: "soa", isSent: true };

it("keeps what is not sent yet, unless the account has a later version", () => {
  const local = (marks: object) => ({ id: "a", createdAt: 1, ...marks });
  expect(merge(undefined, remote, "soa")).toEqual(received);
  expect(merge(local({ updatedAt: 20, isSent: true }), remote, "soa")).toEqual(received);
  expect(merge(local({ updatedAt: 5 }), remote, "soa")).toEqual(received);
  expect(merge(local({ updatedAt: 20 }), remote, "soa")).toBeUndefined();
  expect(merge(local({ updatedAt: 5, isDeleted: true }), remote, "soa")).toBeUndefined();
});

it("sends what guests saved, but nothing of another user", () => {
  const item = { id: "a", createdAt: 1 };
  expect(isToSend(item, "soa")).toBe(true);
  expect(isToSend({ ...item, ownerId: "soa" }, "soa")).toBe(true);
  expect(isToSend({ ...item, ownerId: "soa", isSent: true }, "soa")).toBe(false);
  expect(isToSend({ ...item, ownerId: "hery" }, "soa")).toBe(false);
});

it("loses nothing offline, and sends it later", async () => {
  saved.sessions.set("a", { id: "a", createdAt: 1 });
  const network = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("Failed to fetch"));
  vi.stubGlobal("fetch", network);
  expect(await startSync("soa")).toBe(false);
  expect(saved.sessions.get("a")).toEqual({ id: "a", createdAt: 1 });

  const page = { userId: "soa", items: [], deleted: [], cursor: 5, hasMore: false };
  network.mockImplementation(async () => Response.json(page));
  expect(await startSync("soa")).toBe(true);
  expect(saved.sessions.get("a")).toMatchObject({ ownerId: "soa", isSent: true });
});

it("forgets an account and what it has, but not the data of others", async () => {
  writeAccount({ userId: "soa", cursors: { sessions: 5, phrases: 5 } });
  const mine = { id: "mine", createdAt: 1, ownerId: "soa", isSent: true };
  saved.sessions.set("mine", mine);
  saved.phrases.set("mine", mine);
  saved.sessions.set("hery", { ...mine, id: "hery", ownerId: "hery" });
  saved.sessions.set("guest", { id: "guest", createdAt: 1 });

  await forgetAccount("soa");
  expect(readAccount()).toBeUndefined();
  expect([...saved.sessions.keys()]).toEqual(["hery", "guest"]);
  expect(saved.phrases.size).toBe(0);
});
