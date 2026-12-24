import { afterEach, beforeEach, expect, it, vi } from "vitest";

const post = (path: string, body: FormData | object, headers?: Record<string, string>) =>
  new Request(`http://localhost/api/${path}`, {
    method: "POST",
    headers,
    body: body instanceof FormData ? body : JSON.stringify(body),
  });

const groqSays = (answer: object) =>
  Response.json({ choices: [{ message: { content: JSON.stringify(answer) } }] });

const providers = vi.fn<typeof fetch>();
const authorization = (call: number) =>
  new Headers(providers.mock.calls[call]![1]!.headers).get("authorization");

const routes = async () => ({
  transcribe: (await import("../../app/api/transcribe/route")).POST,
  summarize: (await import("../../app/api/summarize/route")).POST,
  phrase: (await import("../../app/api/phrase/route")).POST,
});

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("GROQ_API_KEYS", "server-key");
  vi.stubEnv("GEMINI_API_KEYS", "");
  vi.stubEnv("DATABASE_URL", "");
  vi.stubGlobal("fetch", providers.mockReset());
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const phrases = { keywords: "bonjour carte", language: "fr" };

it("builds phrases with the server's key, or with the user's when given", async () => {
  const { phrase } = await routes();
  providers.mockImplementation(async () => groqSays({ candidates: ["a", "b", "c"] }));

  const response = await phrase(post("phrase", phrases));
  expect(await response.json()).toEqual({ candidates: ["a", "b", "c"] });
  await phrase(post("phrase", phrases, { "x-groq-key": "my-key" }));

  expect([authorization(0), authorization(1)]).toEqual(["Bearer server-key", "Bearer my-key"]);
});

it("transcribes an uploaded file and summarizes a transcript", async () => {
  const { transcribe, summarize } = await routes();
  const form = new FormData();
  form.set("audio", new File(["sound"], "a.webm", { type: "audio/webm;codecs=opus" }));
  form.set("language", "fr");
  providers.mockResolvedValueOnce(Response.json({ text: " Bonjour. " }));
  expect(await (await transcribe(post("transcribe", form))).json()).toEqual({ text: "Bonjour." });

  providers.mockResolvedValueOnce(groqSays({ bullets: ["b"], keywords: ["k"] }));
  const body = { transcript: "un deux trois", durationSeconds: 0.5, language: "fr" };
  expect(await (await summarize(post("summarize", body))).json()).toEqual({
    title: "",
    bullets: ["b"],
    keywords: ["k"],
    detectedPace: "fast",
  });
});

it("rejects bad input and other sites without calling a provider", async () => {
  const { transcribe, summarize, phrase } = await routes();
  const statuses = await Promise.all([
    phrase(post("phrase", { ...phrases, language: "en" })),
    phrase(post("phrase", { ...phrases, keywords: " " })),
    transcribe(post("transcribe", new FormData())),
    summarize(post("summarize", { transcript: "a", durationSeconds: 0, language: "fr" })),
    phrase(post("phrase", phrases, { "sec-fetch-site": "cross-site" })),
    transcribe(post("transcribe", {}, { "content-length": "99000000" })),
  ]);
  expect(statuses.map(({ status }) => status)).toEqual([400, 400, 400, 400, 403, 413]);
  expect(providers).not.toHaveBeenCalled();
});

it("limits guests, less strictly those who bring a key", async () => {
  const { phrase } = await routes();
  providers.mockImplementation(async () => groqSays({ candidates: ["a", "b", "c"] }));
  for (let i = 0; i < 60; i++) expect((await phrase(post("phrase", phrases))).status).toBe(200);
  const refused = await phrase(post("phrase", phrases));
  expect(refused.status).toBe(429);
  expect(Number(refused.headers.get("retry-after"))).toBeGreaterThan(0);
  expect(providers).toHaveBeenCalledTimes(60);
  expect((await phrase(post("phrase", phrases, { "x-groq-key": "my-key" }))).status).toBe(200);
});

it("answers browser extensions, and only them, from another origin", async () => {
  const { phrase } = await routes();
  const { OPTIONS } = await import("../../app/api/phrase/route");
  const ask = (origin: string) =>
    OPTIONS(new Request("http://localhost/api/phrase", { method: "OPTIONS", headers: { origin } }));
  const extension = "chrome-extension://abcdefgh";

  expect(ask(extension).status).toBe(204);
  expect(ask(extension).headers.get("access-control-allow-headers")).toContain("x-groq-key");
  expect(ask("https://example.com").status).toBe(403);

  const headers = { origin: extension, "sec-fetch-site": "cross-site" };
  providers.mockImplementation(async () => groqSays({ candidates: ["a", "b", "c"] }));
  const response = await phrase(post("phrase", phrases, headers));
  expect(response.status).toBe(200);
  expect(response.headers.get("access-control-allow-origin")).toBe(extension);
  // Errors must be readable too.
  const failed = await phrase(post("phrase", { ...phrases, language: "en" }, headers));
  expect(failed.status).toBe(400);
  expect(failed.headers.get("access-control-allow-origin")).toBe(extension);
});

it("tells an exhausted quota from a provider failure, and leaks neither", async () => {
  const { transcribe, phrase } = await routes();
  const form = new FormData();
  form.set("audio", new File(["sound"], "a.webm", { type: "audio/webm" }));
  form.set("language", "fr");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});

  providers.mockRejectedValueOnce(new TypeError("fetch failed", { cause: new Error("offline") }));
  expect((await transcribe(post("transcribe", form))).status).toBe(502);
  expect(log).toHaveBeenCalledOnce();

  providers.mockResolvedValueOnce(new Response("secret detail", { status: 429 }));
  const limited = await phrase(post("phrase", phrases));
  expect(limited.status).toBe(503);
  expect(await limited.text()).not.toContain("secret");
});
