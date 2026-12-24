import { readFileSync } from "node:fs";
import { beforeEach, expect, it, vi } from "vitest";

const ORIGIN = "http://localhost:3000";
const source = readFileSync(new URL("../../public/sw.js", import.meta.url), "utf8");

const FILES: Record<string, string> = {
  "/": '<link href="/_next/static/chunks/a.css"/><script src="/_next/static/chunks/a.js"></script>',
  "/sessions": '<script src="/_next/static/chunks/a.js"></script>',
  "/settings": "Réglages",
  "/manifest.webmanifest": "{}",
  "/icon-192.png": "192",
  "/icon-512.png": "512",
  "/_next/static/chunks/a.js": "code",
  "/_next/static/chunks/a.css": "@font-face{src:url(../media/font.woff2)}",
  "/_next/static/media/font.woff2": "font",
  "/api/auth/get-session": '{"user":"soa"}',
  "/api/user/sessions": '{"items":["secret"]}',
};

const pathOf = (key: string | { url: string }) =>
  new URL(typeof key === "string" ? key : key.url, ORIGIN).href.replace(ORIGIN, "");

let isOffline = false;
const network = vi.fn(async (key: string | { url: string }) => {
  if (isOffline) throw new TypeError("Failed to fetch");
  const path = pathOf(key);
  const body = FILES[path];
  const response = new Response(body, { status: body === undefined ? 404 : 200 });
  Object.defineProperty(response, "url", { value: new URL(path, ORIGIN).href });
  return response;
});

type Handler = (event: object) => void;

/** Runs the real file with caches in memory. */
function start(stores = new Map<string, Map<string, Response>>()) {
  const handlers: Record<string, Handler> = {};
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    open: async (name: string) => {
      const store = stores.get(name) ?? new Map<string, Response>();
      stores.set(name, store);
      const put = async (key: string | Request, response: Response) =>
        void store.set(pathOf(key), response);
      return {
        put,
        addAll: async (paths: string[]) => {
          for (const path of paths) await put(path, await network(path));
        },
      };
    },
    match: async (key: string | Request) => {
      for (const store of stores.values()) {
        const found = store.get(pathOf(key));
        if (found) return found.clone();
      }
    },
  };
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (name: string, handler: Handler) => (handlers[name] = handler),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  new Function("self", "caches", "fetch", source)(self, caches, network);

  /** Sends an event, and waits for all it started. */
  async function send(name: string, details: object = {}): Promise<Response | undefined> {
    const work: Promise<unknown>[] = [];
    let answer: Promise<Response> | undefined;
    handlers[name]!({
      ...details,
      waitUntil: (task: Promise<unknown>) => work.push(task),
      respondWith: (response: Promise<Response>) => (answer = response),
    });
    const response = await answer;
    await Promise.all(work);
    return response;
  }
  const get = (path: string, mode = "cors") =>
    send("fetch", { request: { url: new URL(path, ORIGIN).href, method: "GET", mode } });
  return { send, get, stores };
}

beforeEach(() => {
  isOffline = false;
  network.mockClear();
});

it("opens every page offline after one visit, with its scripts and fonts", async () => {
  const { send, get } = start();
  await send("install");
  isOffline = true;
  for (const path of ["/", "/sessions", "/settings"]) {
    expect(await (await get(path, "navigate"))!.text()).toBe(FILES[path]);
  }
  expect(await (await get("/sessions?id=1", "navigate"))!.text()).toBe(FILES["/sessions"]);
  expect(await (await get("/_next/static/media/font.woff2"))!.text()).toBe("font");
  expect((await get("/sessions?_rsc=1"))!.type).toBe("error");
});

it("prefers the network for pages, and the cache for build files", async () => {
  const { send, get } = start();
  await send("install");
  const old = FILES["/settings"]!;
  FILES["/settings"] = "Nouveaux réglages";
  try {
    expect(await (await get("/settings", "navigate"))!.text()).toBe("Nouveaux réglages");
    isOffline = true;
    expect(await (await get("/settings", "navigate"))!.text()).toBe("Nouveaux réglages");
  } finally {
    FILES["/settings"] = old;
  }
  isOffline = false;
  network.mockClear();
  await get("/_next/static/chunks/a.js");
  expect(network).not.toHaveBeenCalled();
});

it("keeps the old page when the new one is not complete", async () => {
  const { send, get } = start();
  await send("install");
  const old = FILES["/"]!;
  FILES["/"] = '<script src="/_next/static/chunks/lost.js"></script>';
  try {
    await get("/", "navigate");
  } finally {
    FILES["/"] = old;
  }
  isOffline = true;
  expect(await (await get("/", "navigate"))!.text()).toBe(old);
});

it("keeps who is signed in, but never the conversations", async () => {
  const { get, stores } = start();
  await get("/api/auth/get-session");
  expect(await get("/api/user/sessions")).toBeUndefined();
  isOffline = true;
  expect(await (await get("/api/auth/get-session"))!.text()).toBe('{"user":"soa"}');
  expect([...stores.get("app-v1")!.keys()]).toEqual(["/api/auth/get-session"]);
});

it("serves the Malagasy voice from the page's cache, which survives an update", async () => {
  const model = "https://huggingface.co/x/resolve/1/onnx/mgvoca.onnx";
  const { send, get, stores } = start(
    new Map([
      ["app-v0", new Map()],
      ["malagasy-voice", new Map([[model, new Response("voice")]])],
    ]),
  );
  await send("activate");
  expect([...stores.keys()]).toEqual(["malagasy-voice"]);
  isOffline = true;
  expect(await (await get(model))!.text()).toBe("voice");
  expect(await get("https://huggingface.co/other")).toBeUndefined();
});
