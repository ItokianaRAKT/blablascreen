import { expect, it } from "vitest";
import {
  countMatches,
  filterSessions,
  formatDate,
  formatDuration,
  splitMatches,
  toMarkdown,
  toPlainText,
} from "./session-text";
import { upgradeSession, type Session } from "./storage";

const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 11, day, hour, minute).getTime();

const session: Session = {
  id: "1",
  createdAt: at(23, 14, 20),
  durationSeconds: 720,
  languages: ["fr"],
  title: "Consultation médecin",
  messages: [
    { speaker: "other", text: "Voici l'ordonnance.", at: at(23, 14, 22) },
    { speaker: "me", text: "Merci !", at: at(23, 14, 23) },
  ],
  bullets: ["Contrôle dans 3 semaines"],
  keywords: ["Santé"],
};

it("exports Markdown and plain text", () => {
  expect(toMarkdown(session)).toBe(`# Consultation médecin

23 décembre 2026 · 14:20 · FR · 12 min

## Résumé

- Contrôle dans 3 semaines

Mots-clés : Santé

## Transcription

**Interlocuteur · 14:22** : Voici l'ordonnance.

**Moi · 14:23** : Merci !
`);
  expect(toPlainText(session)).toBe(
    "Interlocuteur · 14:22 : Voici l'ordonnance.\nMoi · 14:23 : Merci !",
  );
});

it.each([
  [at(23, 0, 5), "Aujourd'hui, 00:05"],
  [at(22, 23, 59), "Hier, 23:59"],
  [at(20, 9), "20 déc., 09:00"],
  [new Date(2025, 0, 2, 9).getTime(), "2 janv. 2025, 09:00"],
])("writes the date %i as %s", (date, expected) => {
  expect(formatDate(date, at(23, 15))).toBe(expected);
});

it("writes durations", () => {
  expect([10, 720, 3900].map(formatDuration)).toEqual(["< 1 min", "12 min", "1 h 05"]);
});

it("finds text whatever its case and accents, and keeps the original letters", () => {
  const text = "Réunion, puis REUNION fin";
  expect(splitMatches(text, "réun")).toEqual(["", "Réun", "ion, puis ", "REUN", "ION fin"]);
  expect(splitMatches("rien", "")).toEqual(["rien"]);
  expect(countMatches([text, "reunion", "rien"], "réunion")).toBe(3);
});

it("filters by language and word, and sorts", () => {
  const older = { ...session, id: "2", title: "Banque", languages: ["fr", "mg"] } as Session;
  const ids = (filter: Partial<Parameters<typeof filterSessions>[1]>) =>
    filterSessions([session, older], { query: "", language: "all", order: "newest", ...filter })
      .map(({ id }) => id)
      .join("");
  expect(ids({})).toBe("12");
  expect(ids({ order: "oldest" })).toBe("21");
  expect(ids({ language: "mg" })).toBe("2");
  expect(ids({ query: "BANQUE" })).toBe("2");
  expect(ids({ query: "ordonnance", language: "fr" })).toBe("12");
});

it("reads sessions saved by the first version", () => {
  const old = {
    id: "1",
    createdAt: 5,
    language: "mg" as const,
    transcript: "Salama\nMoi : Misaotra",
    bullets: [],
    keywords: ["a"],
  };
  expect(upgradeSession(old)).toEqual({
    id: "1",
    createdAt: 5,
    languages: ["mg"],
    title: "",
    messages: [
      { speaker: "other", text: "Salama" },
      { speaker: "me", text: "Misaotra" },
    ],
    bullets: [],
    keywords: ["a"],
  });
  expect(upgradeSession(session)).toBe(session);
});
