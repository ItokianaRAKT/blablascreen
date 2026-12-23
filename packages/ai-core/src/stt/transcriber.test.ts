import { afterEach, expect, it, vi } from "vitest";
import { createAiKeys } from "../providers/key-rotator";
import { ENV, failure, geminiSays, mockFetch } from "../test-utils";
import { transcribe } from "./transcriber";

const audioBase64 = btoa("sound");
afterEach(() => vi.unstubAllGlobals());

it("sends French audio to Whisper as a file and cleans the result", async () => {
  const { init, url } = mockFetch(
    failure(429),
    Response.json({ text: " Bonjour. Sous-titres réalisés par la communauté d'Amara.org" }),
  );
  const text = await transcribe(createAiKeys(ENV), {
    audioBase64,
    mimeType: "audio/webm;codecs=opus",
    language: "fr",
    context: "Au guichet",
  });

  expect(text).toBe("Bonjour.");
  expect(url(1)).toBe("https://api.groq.com/openai/v1/audio/transcriptions");
  expect(init(1).headers).toEqual({ authorization: "Bearer groq-b" });
  const form = init(1).body as FormData;
  expect(form.get("model")).toBe("whisper-large-v3-turbo");
  expect(form.get("language")).toBe("fr");
  expect(form.get("prompt")).toBe("Au guichet");
  const file = form.get("file") as File;
  expect([file.name, file.type, await file.text()]).toEqual(["audio.webm", "audio/webm", "sound"]);
});

it("sends Malagasy audio inline to Gemini", async () => {
  const { init, json, url } = mockFetch(failure(429), geminiSays("Salama tompoko\n"));
  const text = await transcribe(createAiKeys(ENV), {
    audioBase64,
    mimeType: "audio/ogg; codecs=opus",
    language: "mg",
    context: "Ao amin'ny birao",
  });

  expect(text).toBe("Salama tompoko");
  expect(url(1)).not.toContain("gem-b");
  expect(init(1).headers).toMatchObject({ "x-goog-api-key": "gem-b" });
  const body = json(1);
  expect(body.contents[0].parts).toEqual([
    { inlineData: { mimeType: "audio/ogg", data: audioBase64 } },
  ]);
  expect(body.systemInstruction.parts[0].text).toContain("Ao amin'ny birao");
});

it("returns an empty string for silence, but fails on a blocked answer", async () => {
  mockFetch(
    Response.json({ candidates: [{ finishReason: "STOP" }] }),
    Response.json({ promptFeedback: { blockReason: "OTHER" } }),
  );
  const keys = createAiKeys(ENV);
  const input = { audioBase64, mimeType: "audio/webm", language: "mg" } as const;
  expect(await transcribe(keys, input)).toBe("");
  await expect(transcribe(keys, input)).rejects.toThrow("no candidate");
});

it("rejects bad audio before any request", async () => {
  const { mock } = mockFetch();
  const keys = createAiKeys(ENV);
  const send = (audio: string, mimeType = "audio/webm") =>
    transcribe(keys, { audioBase64: audio, mimeType, language: "fr" });
  await expect(send(audioBase64, "video/avi")).rejects.toThrow("Unsupported audio type");
  await expect(send("")).rejects.toThrow("empty");
  await expect(send("a".repeat(15_000_001))).rejects.toThrow("too large");
  await expect(send("not base64!")).rejects.toThrow();
  expect(mock).not.toHaveBeenCalled();
});
