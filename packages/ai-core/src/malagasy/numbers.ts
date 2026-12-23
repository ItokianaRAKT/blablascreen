/*
 * Adapted from Babakoto, packages/malagasy-text/src/malagasy_text/numbers.py
 * https://github.com/colombefioren/BABAKOTO
 * Copyright 2026 The Babakoto contributors. Licensed under the Apache License, Version 2.0
 * (see LICENSES/Apache-2.0.txt). Ported from Python to TypeScript.
 *
 * Upstream marks most forms above 100 as pending review by a native speaker.
 */

const DIGITS = "aotra iray roa telo efatra dimy enina fito valo sivy".split(" ");
const TENS = "_ folo roapolo telopolo efapolo dimampolo enimpolo fitopolo valopolo sivifolo".split(
  " ",
);
const HUNDREDS =
  "_ zato roanjato telonjato efajato dimanjato eninjato fitonjato valonjato sivinjato".split(" ");
const SCALES = [
  [1e3, "arivo"],
  [1e6, "tapitrisa"],
  [1e9, "lavitrisa"],
] as const;

/** Form a unit takes when joined to a larger part: "iraika amby roapolo". */
const joinedUnit = (unit: number) => (unit === 1 ? "iraika" : DIGITS[unit]!);

/** Reads a digit string one digit at a time, ignoring any separator. */
export function digitsToWords(digits: string): string {
  return Array.from(digits.matchAll(/[0-9]/g), ([digit]) => DIGITS[Number(digit)]).join(" ");
}

/** Spells a non-negative integer, lowest part first. From 10^12 up, it is read digit by digit. */
export function numberToWords(n: number): string {
  if (!Number.isSafeInteger(n) || n < 0) {
    throw new RangeError("Expected a non-negative safe integer");
  }
  if (n >= 1e12) return digitsToWords(String(n));
  if (n < 10) return DIGITS[n]!;

  const unit = n % 10;
  const tens = Math.floor(n / 10) % 10;
  const hundreds = Math.floor(n / 100) % 10;

  const parts: string[] = [];
  if (unit && tens === 1) parts.push(`${joinedUnit(unit)} ambin'ny folo`);
  else {
    if (unit) parts.push(joinedUnit(unit));
    if (tens) parts.push(TENS[tens]!);
  }
  if (hundreds) parts.push(HUNDREDS[hundreds]!);
  for (const [scale, name] of SCALES) {
    const count = Math.floor(n / scale) % 1000;
    if (count) parts.push(count === 1 && scale === 1e3 ? name : `${numberToWords(count)} ${name}`);
  }

  const [first, ...rest] = parts;
  if (rest.length === 0) return first!;
  // A bare unit joins the next part with "amby", every other join is "sy".
  const firstJoin = unit && tens !== 1 ? "amby" : "sy";
  return `${first} ${firstJoin} ${rest.join(" sy ")}`;
}
