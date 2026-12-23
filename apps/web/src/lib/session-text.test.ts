import { expect, it } from "vitest";
import { matches, splitMatches, toFile } from "./session-text";

const session = {
  id: "1",
  createdAt: new Date(2026, 11, 23, 14, 5).getTime(),
  language: "fr" as const,
  transcript: "Bonjour.\nExamen lundi.",
  bullets: ["Examen lundi"],
  keywords: ["Examen", "lundi"],
};

it("exports Markdown and plain text", () => {
  expect(toFile(session, "md")).toBe(
    `# Séance du 23 décembre 2026 à 14:05

Langue : Français

## Résumé

- Examen lundi

Mots-clés : Examen, lundi

## Transcription

Bonjour.

Examen lundi.
`,
  );
  const plain = toFile({ ...session, bullets: [], keywords: [] }, "txt");
  expect(plain).not.toMatch(/#|Résumé|Mots-clés/);
});

it("finds text whatever its case and accents, and keeps the original letters", () => {
  expect(splitMatches("Réunion, puis REUNION 🎓 fin", "réun")).toEqual([
    "",
    "Réun",
    "ion, puis ",
    "REUN",
    "ION 🎓 fin",
  ]);
  expect(splitMatches("rien", "x")).toEqual(["rien"]);
  expect(splitMatches("rien", "")).toEqual(["rien"]);
  expect(matches("L'été", "ete")).toBe(true);
});
