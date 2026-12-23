import { afterEach, expect, it, vi } from "vitest";
import { createAiKeys } from "../providers/key-rotator";
import { ENV, failure, geminiSays, groqSays, mockFetch } from "../test-utils";
import { summarizeLive } from "./live-summarizer";

afterEach(() => vi.unstubAllGlobals());

const fr = { transcript: "Le bureau ferme à midi", durationSeconds: 5, language: "fr" } as const;
const answer = { bullets: ["Fermeture à midi"], keywords: ["midi"] };

it("summarizes with Groq in the requested language", async () => {
  const { json } = mockFetch(groqSays(JSON.stringify(answer)));
  expect(await summarizeLive(createAiKeys(ENV), fr)).toEqual({
    ...answer,
    title: "",
    detectedPace: "normal",
  });
  expect(json(0).model).toBe("openai/gpt-oss-120b");
  expect(json(0).messages[0].content).toContain("French");
  expect(json(0).response_format.json_schema.schema.required).toEqual([
    "title",
    "bullets",
    "keywords",
  ]);
});

it.each([
  ["code fences", "```json\n" + JSON.stringify(answer) + "\n```"],
  ["prose", `Voici le résumé : ${JSON.stringify(answer)} Bonne lecture !`],
])("reads JSON wrapped in %s", async (_, text) => {
  mockFetch(groqSays(text));
  expect(await summarizeLive(createAiKeys(ENV), fr)).toMatchObject(answer);
});

it("limits and cleans what the model returns", async () => {
  const keywords = Array.from({ length: 20 }, (_, i) => `mot ${i}`);
  mockFetch(
    groqSays(
      JSON.stringify({
        title: [" Mairie "],
        bullets: [" a ", "", "a", 4, "b", "c", "d"],
        keywords,
      }),
    ),
  );
  const summary = await summarizeLive(createAiKeys(ENV), fr);
  expect(summary.title).toBe("Mairie");
  expect(summary.bullets).toEqual(["a", "b", "c"]);
  expect(summary.keywords).toHaveLength(8);
});

it.each([
  ["is down", () => [failure(500)]],
  ["has no key left", () => [failure(429), failure(429)]],
  ["returns broken JSON", () => [groqSays('{"bullets": ["a"')]],
  ["returns the wrong shape", () => [groqSays('{"bullets": "a", "keywords": []}')]],
  ["returns nothing", () => [groqSays("null")]],
])("falls back to Gemini when Groq %s, in Malagasy too", async (_, groqResponses) => {
  const { json, mock } = mockFetch(...groqResponses(), geminiSays(JSON.stringify(answer)));
  const summary = await summarizeLive(createAiKeys(ENV), { ...fr, language: "mg" });
  expect(summary.bullets).toEqual(answer.bullets);
  const last = json(mock.mock.calls.length - 1);
  expect(last.systemInstruction.parts[0].text).toContain("Malagasy");
  expect(last.generationConfig.responseFormat.text.mimeType).toBe("APPLICATION_JSON");
});

it("reports every failure when no provider answers", async () => {
  mockFetch(failure(500, "groq down"), failure(503, "gemini down"));
  const error = await summarizeLive(createAiKeys(ENV), fr).catch((e: unknown) => e);
  expect((error as AggregateError).errors.map(String).join()).toMatch(/groq down.*gemini down/);
});

it("measures the pace from the duration", async () => {
  mockFetch(groqSays(JSON.stringify(answer)));
  const fast = { ...fr, transcript: "mot ".repeat(40), durationSeconds: 10 };
  expect((await summarizeLive(createAiKeys(ENV), fast)).detectedPace).toBe("fast");
});

it("only sends the end of a long transcript", async () => {
  const { json } = mockFetch(groqSays(JSON.stringify(answer)));
  await summarizeLive(createAiKeys(ENV), { ...fr, transcript: `${"mot ".repeat(5_000)}fin` });
  const sent: string = json(0).messages[1].content;
  expect(sent).toHaveLength(6_000);
  expect(sent.endsWith("fin")).toBe(true);
});

it("spends no request on an empty transcript", async () => {
  const { mock } = mockFetch();
  expect(await summarizeLive(createAiKeys(ENV), { ...fr, transcript: "  " })).toEqual({
    title: "",
    bullets: [],
    keywords: [],
    detectedPace: "normal",
  });
  expect(mock).not.toHaveBeenCalled();
});
