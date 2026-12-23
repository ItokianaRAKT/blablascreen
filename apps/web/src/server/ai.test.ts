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
