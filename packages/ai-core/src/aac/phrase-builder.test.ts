import { afterEach, expect, it, vi } from "vitest";
import { createAiKeys } from "../providers/key-rotator";
import { ENV, failure, geminiSays, groqSays, mockFetch } from "../test-utils";
import { buildPhrases } from "./phrase-builder";

afterEach(() => vi.unstubAllGlobals());

const candidates = ["Un.", "Deux.", "Trois."];
const answer = JSON.stringify({ candidates });
const fr = { keywords: "bonjour carte étudiant bureau", language: "fr" } as const;
const mg = { keywords: "salama karatra mpianatra birao", language: "mg" } as const;

it("asks Groq's fast model for French, with the keywords and context", async () => {
  const { json } = mockFetch(groqSays(answer));
  expect(await buildPhrases(createAiKeys(ENV), { ...fr, context: "À l'accueil" })).toEqual(
    candidates,
  );
  expect(json(0).model).toBe("openai/gpt-oss-20b");
  expect(json(0).messages[0].content).toContain("French");
  expect(JSON.parse(json(0).messages[1].content)).toEqual({
    keywords: fr.keywords,
    context: "À l'accueil",
  });
});

it("asks Gemini for Malagasy, then Groq if it fails", async () => {
  const { json, url } = mockFetch(geminiSays(answer), failure(503), groqSays(answer));
  const keys = createAiKeys(ENV);
  expect(await buildPhrases(keys, mg)).toEqual(candidates);
  expect(url(0)).toContain("gemini-3.5-flash-lite:generateContent");
  expect(json(0).systemInstruction.parts[0].text).toContain("Malagasy");

  expect(await buildPhrases(keys, mg)).toEqual(candidates);
  expect(url(2)).toContain("groq.com");
});

it("always returns three distinct candidates", async () => {
  mockFetch(
    groqSays(JSON.stringify({ candidates: ["Un.", "Un.", "Deux."] })),
    geminiSays(JSON.stringify({ candidates: [...candidates, "Quatre."] })),
  );
  expect(await buildPhrases(createAiKeys(ENV), fr)).toEqual(candidates);
});

it("rejects missing or oversized keywords before any request", async () => {
  const { mock } = mockFetch();
  const keys = createAiKeys(ENV);
  await expect(buildPhrases(keys, { ...fr, keywords: " " })).rejects.toThrow("empty");
  await expect(buildPhrases(keys, { ...fr, keywords: "a".repeat(501) })).rejects.toThrow("long");
  expect(mock).not.toHaveBeenCalled();
});
