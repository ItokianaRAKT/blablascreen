import { expect, it } from "vitest";
import { toMgvocaTokens } from "./mgvoca";

// Symbols of onnx/mgvoca.json, in the model's order.
const SYMBOLS = [..."_^$ #", ...`,.?!;:"'()—…`, ..."bdfghjklmnñprstvzcqwx", ..."aeiyoôu"];

/** Writes tokens back as text, with stressed letters in capitals. */
function read(sentence: string): string {
  const { tokens, stress } = toMgvocaTokens(sentence);
  expect(stress).toHaveLength(tokens.length);
  return tokens
    .map((token, i) => (stress[i] ? SYMBOLS[token]!.toUpperCase() : SYMBOLS[token]))
    .join("");
}

it("uses the ids of the published symbol table", () => {
  expect(toMgvocaTokens("Bà!")).toEqual({ tokens: [1, 17, 38, 8, 2], stress: [0, 0, 1, 0, 0] });
});

it.each([
  ["Misaotra betsaka.", "^misAotra bEtsaka.$"],
  ["Tsy azoko ny teny", "^tsy azOko ny tEny$"],
  ["any an-tanàna", "^Any antanAna$"],
  ["Ny ambin'ny folo", "^ny ambInny fOlo$"],
  ["Aiza, « tsara » ??", '^aIza,"tsAra"?$'],
  ["çéŋ ôñ", "^señ ôñ$"],
])("stresses %s", (sentence, expected) => {
  expect(read(sentence)).toBe(expected);
});
