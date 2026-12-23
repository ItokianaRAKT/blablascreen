import { expect, it } from "vitest";
import { upgradeSession } from "./storage";

it("reads sessions saved by the first version", () => {
  const old = {
    id: "1",
    createdAt: 5,
    language: "mg" as const,
    transcript: "Salama\nMoi : Misaotra",
    bullets: [],
    keywords: ["a"],
  };
  const upgraded = upgradeSession(old);
  expect(upgraded).toEqual({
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
  expect(upgradeSession(upgraded)).toBe(upgraded);
});
