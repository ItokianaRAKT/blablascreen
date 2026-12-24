import { expect, it, vi } from "vitest";
import { readAccess, readEntry } from "./access";
import { readAccount } from "./account";

vi.mock("./account", () => ({ readAccount: vi.fn() }));

const pending = { data: null, error: null, isPending: true };
const guest = { ...pending, isPending: false };
const offline = { ...guest, error: { status: 503 } };

it("locks guests, once the server has answered", () => {
  expect(readAccess(pending, undefined)).toBeUndefined();
  expect(readAccess(guest, undefined)).toBe(false);
  expect(readAccess(offline, undefined)).toBe(false);
  expect(readAccess({ ...guest, data: {} }, false)).toBe(true);
});

it("lets signed-in users in while offline, but not after the end of their session", () => {
  vi.mocked(readAccount).mockReturnValue({ userId: "soa", cursors: { sessions: 0, phrases: 0 } });
  expect(readAccess(pending, undefined)).toBe(true);
  expect(readAccess(offline, undefined)).toBe(true);
  expect(readAccess(guest, true)).toBe(false);
  expect(readAccess(pending, false)).toBe(false);
  expect(readAccess(offline, false)).toBe(false);
});

it("welcomes those who are not signed in, until they choose to be guests", () => {
  const visitor = { canSave: false, isGuest: false, hasConversation: false };
  expect(readEntry({ ...visitor, canSave: undefined })).toBe("loading");
  expect(readEntry(visitor)).toBe("welcome");
  expect(readEntry({ ...visitor, canSave: true })).toBe("app");
  expect(readEntry({ ...visitor, isGuest: true })).toBe("app");
  expect(readEntry({ ...visitor, hasConversation: true })).toBe("app");
});
