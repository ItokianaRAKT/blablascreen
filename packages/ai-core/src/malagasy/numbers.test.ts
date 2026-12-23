/*
 * Upstream cases adapted from Babakoto, packages/malagasy-text/tests
 * https://github.com/colombefioren/BABAKOTO
 * Copyright 2026 The Babakoto contributors. Licensed under the Apache License, Version 2.0
 * (see LICENSES/Apache-2.0.txt).
 */
import { expect, it } from "vitest";
import { digitsToWords, numberToWords } from "./numbers";

const UPSTREAM: [number, string][] = [
  [0, "aotra"],
  [1, "iray"],
  [2, "roa"],
  [3, "telo"],
  [4, "efatra"],
  [5, "dimy"],
  [6, "enina"],
  [7, "fito"],
  [8, "valo"],
  [9, "sivy"],
  [10, "folo"],
  [11, "iraika ambin'ny folo"],
  [12, "roa ambin'ny folo"],
  [13, "telo ambin'ny folo"],
  [14, "efatra ambin'ny folo"],
  [15, "dimy ambin'ny folo"],
  [16, "enina ambin'ny folo"],
  [17, "fito ambin'ny folo"],
  [18, "valo ambin'ny folo"],
  [19, "sivy ambin'ny folo"],
  [20, "roapolo"],
  [21, "iraika amby roapolo"],
  [25, "dimy amby roapolo"],
  [30, "telopolo"],
  [31, "iraika amby telopolo"],
  [40, "efapolo"],
  [45, "dimy amby efapolo"],
  [50, "dimampolo"],
  [59, "sivy amby dimampolo"],
  [60, "enimpolo"],
  [70, "fitopolo"],
  [80, "valopolo"],
  [90, "sivifolo"],
  [99, "sivy amby sivifolo"],
  [100, "zato"],
  [101, "iraika amby zato"],
  [110, "folo sy zato"],
  [111, "iraika ambin'ny folo sy zato"],
  [120, "roapolo sy zato"],
  [125, "dimy amby roapolo sy zato"],
  [200, "roanjato"],
  [250, "dimampolo sy roanjato"],
  [300, "telonjato"],
  [400, "efajato"],
  [500, "dimanjato"],
  [600, "eninjato"],
  [700, "fitonjato"],
  [800, "valonjato"],
  [900, "sivinjato"],
  [999, "sivy amby sivifolo sy sivinjato"],
  [1000, "arivo"],
  [1001, "iraika amby arivo"],
  [1500, "dimanjato sy arivo"],
  [2000, "roa arivo"],
  [3000, "telo arivo"],
  [5000, "dimy arivo"],
  [2025, "dimy amby roapolo sy roa arivo"],
  [10000, "folo arivo"],
  [25000, "dimy amby roapolo arivo"],
  [100000, "zato arivo"],
  [1000000, "iray tapitrisa"],
  [2500000, "dimanjato arivo sy roa tapitrisa"],
  [1000000000, "iray lavitrisa"],
];

it.each(UPSTREAM)("spells %d", (number, words) => {
  expect(numberToWords(number)).toBe(words);
});

it("rejects numbers it cannot spell", () => {
  for (const bad of [-1, 1.5, Number.NaN, 2 ** 60]) {
    expect(() => numberToWords(bad)).toThrow(RangeError);
  }
});

it("reads numbers from 10^12 digit by digit", () => {
  expect(numberToWords(1e12)).toBe(`iray${" aotra".repeat(12)}`);
});

it("ignores separators when reading digits", () => {
  expect(digitsToWords("12 3")).toBe("iray roa telo");
});
