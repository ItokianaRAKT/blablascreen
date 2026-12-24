import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";

// One for the whole file, because it takes seconds to start.
const database = vi.hoisted(() => import("./test-db").then(({ createTestDb }) => createTestDb()));
vi.mock("./db", async () => ({ db: await database }));

beforeAll(async () => void (await Promise.all([database, import("./auth")])), 60_000);

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("BETTER_AUTH_SECRET", "a-secret-only-for-tests-0123456789");
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
  vi.stubEnv("GOOGLE_CLIENT_ID", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

const post = (path: string, body: object, headers?: HeadersInit) =>
  new Request(`http://localhost:3000/api/auth/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost:3000", ...headers },
    body: JSON.stringify(body),
  });
const person = { name: "Soa", email: "soa@example.com", password: "correct horse" };

const cookieOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

it("creates an account, signs in, and signs out", async () => {
  const { POST } = await import("../../app/api/auth/[...all]/route");
  const { readUserId, signInMethods } = await import("./auth");
  expect(signInMethods).toEqual({ password: true, google: false });

  const created = await POST(post("sign-up/email", person));
  expect(created.status).toBe(200);
  const { user } = await created.json();
  expect((await POST(post("sign-in/email", { ...person, password: "wrong one" }))).status).toBe(
    401,
  );

  const cookie = cookieOf(await POST(post("sign-in/email", person)));
  const asSoa = new Request("http://localhost:3000/", { headers: { cookie } });
  expect(await readUserId(asSoa)).toBe(user.id);
  expect(await readUserId(new Request("http://localhost:3000/"))).toBeUndefined();

  expect((await POST(post("sign-out", {}, { cookie }))).status).toBe(200);
  expect(await readUserId(asSoa)).toBeUndefined();
});

it("keeps a session 30 days after its last use, and ends it for the extension at sign-out", async () => {
  const { GET, POST } = await import("../../app/api/auth/[...all]/route");
  const link = await import("../../app/api/user/link/route");
  const { auth, readUserId } = await import("./auth");
  const DAY = 24 * 3600_000;
  const start = Date.now();
  vi.useFakeTimers({ now: start, toFake: ["Date"] });

  const cookie = cookieOf(
    await POST(post("sign-up/email", { ...person, email: "hery@example.com" })),
  );
  const web = () => new Request("http://localhost:3000/", { headers: { cookie } });
  const open = () =>
    GET(new Request("http://localhost:3000/api/auth/get-session", { headers: { cookie } }));
  const { token: code } = await auth!.api.generateOneTimeToken({ headers: { cookie } });
  const linked = await link.POST(
    new Request("http://localhost:3000/api/user/link", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
  );
  const { token } = await linked.json();
  const extension = () =>
    new Request("http://localhost:3000/", { headers: { authorization: `Bearer ${token}` } });

  // Less than a day: no new cookie. Then one, even if another route read the session first.
  vi.setSystemTime(start + DAY / 2);
  expect((await open()).headers.getSetCookie()).toEqual([]);
  vi.setSystemTime(start + 2 * DAY);
  expect(await readUserId(web())).toBeTruthy();
  expect((await open()).headers.get("set-cookie")).toContain("Max-Age=2592000");

  // The extension alone keeps it alive too.
  vi.setSystemTime(start + 31 * DAY);
  expect(await readUserId(extension())).toBeTruthy();
  vi.setSystemTime(start + 60 * DAY);
  expect(await readUserId(extension())).toBeTruthy();

  expect((await POST(post("sign-out", {}, { cookie }))).status).toBe(200);
  expect(await readUserId(extension())).toBeUndefined();

  const other = cookieOf(await POST(post("sign-in/email", person)));
  const later = new Request("http://localhost:3000/", { headers: { cookie: other } });
  expect(await readUserId(later)).toBeTruthy();
  vi.setSystemTime(start + 91 * DAY);
  expect(await readUserId(later)).toBeUndefined();
});

it("offers no account without a secret, and Google only with its keys", async () => {
  vi.stubEnv("BETTER_AUTH_SECRET", "");
  const guest = await import("./auth");
  expect(guest.signInMethods).toEqual({ password: false, google: false });
  const { GET } = await import("../../app/api/auth/[...all]/route");
  expect((await GET(new Request("http://localhost:3000/api/auth/get-session"))).status).toBe(404);

  vi.resetModules();
  vi.stubEnv("BETTER_AUTH_SECRET", "a-secret-only-for-tests-0123456789");
  vi.stubEnv("GOOGLE_CLIENT_ID", "id");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
  expect((await import("./auth")).signInMethods).toEqual({ password: true, google: true });
});

it("counts requests by the hour in the database, even at the same time", async () => {
  const { limit } = await import("./rate-limit");
  vi.useFakeTimers({ now: 1_800_000_000_000, toFake: ["Date"] });
  const ask = (isTrusted = false) => limit("phrase", "ip:1.2.3.4", isTrusted);
  const waits = await Promise.all(Array.from({ length: 61 }, () => ask()));
  expect(waits.filter((wait) => wait === undefined)).toHaveLength(60);
  expect(waits.find(Boolean)).toBe(3600);
  // More for those who sign in, and nothing changes for others.
  expect(await ask(true)).toBeUndefined();
  expect(await limit("phrase", "ip:5.6.7.8", false)).toBeUndefined();

  vi.setSystemTime(1_800_003_600_000);
  expect(await ask()).toBeUndefined();
});
