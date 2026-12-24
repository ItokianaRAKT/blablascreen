import { beforeEach, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, type StoredSession } from "./state";
import { uploadSessions } from "./upload";

const area = (data: Record<string, unknown>) => ({
  data,
  get: async (key: string | null) => structuredClone(key === null ? data : { [key]: data[key] }),
  set: async (change: object) => void Object.assign(data, structuredClone(change)),
});
const session = (id: string, updatedAt?: number): StoredSession => ({
  id,
  createdAt: 5,
  updatedAt,
  title: id,
  segments: [],
  summary: null,
});

const server = vi.fn<typeof fetch>();
let local: ReturnType<typeof area>;
let temporary: ReturnType<typeof area>;
const sent = () => server.mock.calls.map(([, init]) => JSON.parse(String(init!.body)).id);

beforeEach(() => {
  local = area({
    settings: { ...DEFAULT_SETTINGS, accountToken: "t.s", accountEmail: "a@b.c" },
    "session:a": session("a"),
    "session:b": session("b", 9),
  });
  temporary = area({ capture: null });
  vi.stubGlobal("chrome", { storage: { local, session: temporary } });
  vi.stubGlobal(
    "fetch",
    server.mockReset().mockImplementation(async () => Response.json({})),
  );
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

it("sends each version once, with the token", async () => {
  await uploadSessions();
  await uploadSessions();
  expect(sent()).toEqual(["a", "b"]);
  expect(new Headers(server.mock.calls[0]![1]!.headers).get("authorization")).toBe("Bearer t.s");

  local.data["session:b"] = session("b", 10);
  await uploadSessions();
  expect(sent()).toEqual(["a", "b", "b"]);
});

it("sends nothing without an account, nor the session being captured", async () => {
  temporary.data.capture = { tabId: 1, title: "", sessionId: "a" };
  await uploadSessions();
  expect(sent()).toEqual(["b"]);

  local.data.settings = DEFAULT_SETTINGS;
  temporary.data.capture = null;
  await uploadSessions();
  expect(sent()).toEqual(["b"]);
});

it("skips what the server refuses, and tries again after a failure", async () => {
  server.mockResolvedValueOnce(new Response("", { status: 400 }));
  await uploadSessions();
  expect(local.data.uploaded).toEqual({ b: 9 });

  server.mockRejectedValueOnce(new TypeError("offline"));
  await uploadSessions();
  await uploadSessions();
  expect(local.data.uploaded).toEqual({ a: 5, b: 9 });
});

it("forgets an account that signed out, and says so", async () => {
  server.mockResolvedValueOnce(new Response("", { status: 401 }));
  await uploadSessions();
  expect(local.data.settings).toMatchObject({ accountToken: "", accountEmail: "" });
  expect(temporary.data.notice).toContain("Reliez-la");
  expect(sent()).toEqual(["a"]);
});
