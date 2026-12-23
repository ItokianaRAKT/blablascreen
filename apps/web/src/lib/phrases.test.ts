import { expect, it } from "vitest";
import { PHRASES, topPhrases } from "./phrases";

it("offers the user's phrases first, and fills up with the ready-made ones", () => {
  const [first, second, third] = PHRASES.Quotidien.map(({ fr }) => fr);
  expect(topPhrases([], "fr")).toEqual([first, second, third]);
  expect(topPhrases(["Un café", second!], "fr")).toEqual(["Un café", second, first]);
  expect(topPhrases(["a", "b", "c", "d"], "mg")).toEqual(["a", "b", "c"]);
});
