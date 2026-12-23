/*
 * Upstream cases adapted from Babakoto, packages/malagasy-text/tests
 * https://github.com/colombefioren/BABAKOTO
 * Copyright 2026 The Babakoto contributors. Licensed under the Apache License, Version 2.0
 * (see LICENSES/Apache-2.0.txt).
 */
import { describe, expect, it } from "vitest";
import { cleanTranscript, normalizeMalagasy, toMalagasySpeech } from "./normalizer";

const UPSTREAM: [string, string][] = [
  ["Salama tompoko", "Salama tompoko"],
  ["", ""],
  ["Misaotra betsaka", "Misaotra betsaka"],
  ["Nanao 3 andro aho", "Nanao telo andro aho"],
  ["Misy 12 olona", "Misy roa ambin'ny folo olona"],
  ["Teraka tamin'ny 1990", "Teraka tamin'ny sivifolo sy sivinjato sy arivo"],
  ["1 000", "arivo"],
  ["12 345", "dimy amby efapolo sy telonjato sy roa ambin'ny folo arivo"],
  ["1.000.000", "iray tapitrisa"],
  ["5.000", "dimy arivo"],
  ["007", "fito"],
  ["0", "aotra"],
  ["42", "roa amby efapolo"],
  ["100", "zato"],
  ["Ny 2 sy 3", "Ny roa sy telo"],
  ["3,5", "telo faingo dimy"],
  ["3.5", "telo faingo dimy"],
  ["0,25", "aotra faingo roa dimy"],
  ["12,75", "roa ambin'ny folo faingo fito dimy"],
  ["1,05", "iray faingo aotra dimy"],
  ["5000 Ar", "dimy arivo ariary"],
  ["Ar 5000", "dimy arivo ariary"],
  ["Ar5000", "dimy arivo ariary"],
  ["1 Ar", "iray ariary"],
  ["100 Ar", "zato ariary"],
  ["0 Ar", "aotra ariary"],
  ["1 Ariary", "iray ariary"],
  ["20000 Ariary", "roapolo arivo ariary"],
  ["12 500 Ar", "dimanjato sy roa ambin'ny folo arivo ariary"],
  ["2 500 000 Ar", "dimanjato arivo sy roa tapitrisa ariary"],
  ["50 MGA", "dimampolo ariary"],
  ["Ar 750", "dimampolo sy fitonjato ariary"],
  ["Le prix est 3000 Ar.", "Le prix est telo arivo ariary."],
  ["1.000 Ar", "arivo ariary"],
  ["10 000 Ar", "folo arivo ariary"],
  ["500 Ar", "dimanjato ariary"],
  ["Tsy mihoatra ny 200 Ar", "Tsy mihoatra ny roanjato ariary"],
  ["Mitentina 15000 Ar ny entana", "Mitentina dimy ambin'ny folo arivo ariary ny entana"],
  ["50%", "dimampolo isan-jato"],
  ["100 %", "zato isan-jato"],
  ["3,5%", "telo faingo dimy isan-jato"],
  ["12%", "roa ambin'ny folo isan-jato"],
  ["0%", "aotra isan-jato"],
  ["5%", "dimy isan-jato"],
  ["Mitombo 25% ny vidiny", "Mitombo dimy amby roapolo isan-jato ny vidiny"],
  ["99%", "sivy amby sivifolo isan-jato"],
  ["14:30", "ora efatra ambin'ny folo sy minitra telopolo"],
  ["8h", "ora valo"],
  ["08:05", "ora valo sy minitra dimy"],
  ["0h15", "ora aotra sy minitra dimy ambin'ny folo"],
  ["23:59", "ora telo amby roapolo sy minitra sivy amby dimampolo"],
  ["12h00", "ora roa ambin'ny folo"],
  ["7h30", "ora fito sy minitra telopolo"],
  ["9:00", "ora sivy"],
  ["Tonga amin'ny 17h45", "Tonga amin'ny ora fito ambin'ny folo sy minitra dimy amby efapolo"],
  ["Note 3: ok", "Note telo: ok"],
  ["25:00", "dimy amby roapolo:aotra"],
  ["00:00", "ora aotra"],
  ["10h", "ora folo"],
  ["01/01/2025", "iray Janoary dimy amby roapolo sy roa arivo"],
  ["25/12/2024", "dimy amby roapolo Desambra efatra amby roapolo sy roa arivo"],
  ["15/08/2023", "dimy ambin'ny folo Aogositra telo amby roapolo sy roa arivo"],
  ["26/06/1960", "enina amby roapolo Jona enimpolo sy sivinjato sy arivo"],
  ["1/2/2000", "iray Febroary roa arivo"],
  ["10/03/2022", "folo Martsa roa amby roapolo sy roa arivo"],
  ["30/04/2021", "telopolo Aprily iraika amby roapolo sy roa arivo"],
  ["05/05/2025", "dimy Mey dimy amby roapolo sy roa arivo"],
  ["07/07/2007", "fito Jolay fito amby roa arivo"],
  ["11/09/2001", "iraika ambin'ny folo Septambra iraika amby roa arivo"],
  ["12/10/2010", "roa ambin'ny folo Oktobra folo sy roa arivo"],
  ["19/11/2019", "sivy ambin'ny folo Novambra sivy ambin'ny folo sy roa arivo"],
  ["40/13/2025", "efapolo/telo ambin'ny folo/dimy amby roapolo sy roa arivo"],
  ["034 12 345 67", "aotra telo efatra iray roa telo efatra dimy enina fito"],
  ["0321234567", "aotra telo roa iray roa telo efatra dimy enina fito"],
  ["033.12.345.67", "aotra telo telo iray roa telo efatra dimy enina fito"],
  ["038 00 111 22", "aotra telo valo aotra aotra iray iray iray roa roa"],
  ["Antsoy ny 034 12 345 67.", "Antsoy ny aotra telo efatra iray roa telo efatra dimy enina fito."],
  ["020 22 123 45", "aotra roa aotra roa roa iray roa telo efatra dimy"],
  ["5 km", "dimy kilaometatra"],
  ["10 kg", "folo kilao"],
  ["25°C", "dimy amby roapolo degre selsiosy"],
  ["100 km", "zato kilaometatra"],
  ["1,5 kg", "iray faingo dimy kilao"],
  ["30 °C", "telopolo degre selsiosy"],
  ["Dr Rakoto", "Dokotera Rakoto"],
  ["Dr. Rakoto", "Dokotera Rakoto"],
  ["M. Rabe", "Andriamatoa Rabe"],
  ["Mr Rabe", "Andriamatoa Rabe"],
  ["Mme Rasoa", "Ramatoa Rasoa"],
  ["Mme. Rasoa", "Ramatoa Rasoa"],
  ["fruits, légumes, etc.", "fruits, légumes, sy ny sisa"],
  ["n° 5", "laharana dimy"],
  ["N°12", "laharana roa ambin'ny folo"],
  ["Rakoto & Rabe", "Rakoto sy Rabe"],
  ["Dr Rabe n° 3", "Dokotera Rabe laharana telo"],
  ["Il coûte 3000 Ar", "Il coûte telo arivo ariary"],
  ["Rendez-vous à 14h30", "Rendez-vous à ora efatra ambin'ny folo sy minitra telopolo"],
  [
    "Le 25/12/2024 à 8h",
    "Le dimy amby roapolo Desambra efatra amby roapolo sy roa arivo à ora valo",
  ],
  ["Tamin’ny 5 andro", "Tamin'ny dimy andro"],
  ["e\u0301", "é"],
  ["  Salama   tompoko  ", "Salama tompoko"],
  ["5\u00a0000 Ar", "dimy arivo ariary"],
];

const ADDED: [string, string][] = [
  // Units glued to the number
  ["5km", "dimy kilaometatra"],
  ["5000Ar", "dimy arivo ariary"],
  // Separators
  ["1.000,50 Ar", "arivo faingo dimy aotra ariary"],
  ["0.125", "aotra faingo iray roa dimy"],
  ["5\u202f000 Ar", "dimy arivo ariary"],
  // Phone numbers with the country code
  ["+261 34 12 345 67", "aotra telo efatra iray roa telo efatra dimy enina fito"],
  ["+261341234567", "aotra telo efatra iray roa telo efatra dimy enina fito"],
  // Digits touching letters
  ["Efitra B2", "Efitra B roa"],
  ["2e", "roa e"],
  // Accented letters are part of the word
  ["éAr 5", "éAr dimy"],
  ["Taille M ity", "Taille M ity"],
  // Dates and times that do not exist are not read as such
  ["8h75", "valo h dimy amby fitopolo"],
];

describe("normalizeMalagasy", () => {
  it.each([...UPSTREAM, ...ADDED])("reads %j", (text, expected) => {
    expect(normalizeMalagasy(text)).toBe(expected);
    expect(normalizeMalagasy(expected)).toBe(expected);
  });

  it("reads very long digit strings digit by digit", () => {
    expect(normalizeMalagasy("9".repeat(100_000))).toMatch(/^sivy sivy/);
    expect(normalizeMalagasy("1".repeat(20))).toBe(Array(20).fill("iray").join(" "));
  });
});

describe("cleanTranscript", () => {
  it.each([
    ["<|mg|><|0.00|> Salama tompoko<|endoftext|>", "Salama tompoko"],
    ["[00:01] Salama [00:00:02.500 --> 00:00:04.000] tompoko", "Salama tompoko"],
    ["00:00:01,000 --> 00:00:04,000\nSalama", "Salama"],
    ["```text\nSalama\n```", "Salama"],
    ["Transcription : Salama", "Salama"],
    ["Bonjour. Sous-titres réalisés par la communauté d'Amara.org", "Bonjour."],
    ["Sous-titrage ST' 501", ""],
    ["Sous-titrage Société Radio-Canada", ""],
    ["Misaotra. Misaotra. Misaotra. Misaotra. Misaotra. Misaotra. Misaotra.", "Misaotra."],
    ["Eny tompoko, eny tompoko, eny tompoko, eny tompoko, eny tompoko, eny tompoko", "Eny tompoko"],
  ])("cleans %j", (text, expected) => {
    expect(cleanTranscript(text)).toBe(expected);
  });

  it.each([
    "Tsara tsara ilay izy",
    "Non, non, non, non !",
    "[mozika] Salama",
    "Fotoana (14:30) ao amin'ny birao",
    "Les sous-titres sont trop petits.",
    "aa aab aab aab aab aab",
  ])("keeps %j", (text) => {
    expect(cleanTranscript(text)).toBe(text);
  });

  it("stays fast on long transcripts", () => {
    const start = performance.now();
    cleanTranscript("a b".repeat(20_000));
    cleanTranscript("Manao ahoana ianareo rehetra, ".repeat(3_000));
    expect(performance.now() - start).toBeLessThan(2_000);
  });
});

describe("toMalagasySpeech", () => {
  it("returns one normalized, punctuated entry per sentence", () => {
    expect(toMalagasySpeech("**Salama** Dr. Rabe! 😀 [mozika] Mila 5000 Ar aho\nMisaotra")).toEqual(
      ["Salama Dokotera Rabe!", "Mila dimy arivo ariary aho.", "Misaotra."],
    );
  });

  it("returns nothing when there is nothing to say", () => {
    expect(toMalagasySpeech("")).toEqual([]);
    expect(toMalagasySpeech("... 😀 [mozika]")).toEqual([]);
  });

  it("splits sentences the model cannot take in one call, without losing words", () => {
    const long = "teny ".repeat(300).trim();
    const pieces = toMalagasySpeech(long);
    expect(pieces.every((piece) => piece.length <= 500)).toBe(true);
    expect(pieces.join(" ").replaceAll(".", "")).toBe(long);
    expect(toMalagasySpeech("a".repeat(1_200)).join("").replaceAll(".", "")).toHaveLength(1_200);
  });
});
