import { expect, it } from "vitest";
import { PHRASES, topPhrases } from "./phrases";

const [first, second, third] = PHRASES.Quotidien.map(({ fr }) => fr);

it("offers starred phrases first, and fills up with the default ones", () => {
  expect(topPhrases([], [], "fr")).toEqual([first, second, third]);
  expect(topPhrases(["Un café", second!], ["Un café"], "fr")).toEqual(["Un café", second, first]);
});

it("ignores favorites that were deleted or are in the other language", () => {
  expect(topPhrases(["Supprimée", PHRASES.Quotidien[3]!.mg], [], "fr")).toEqual([
    first,
    second,
    third,
  ]);
});
