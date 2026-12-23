/*
 * normalizeMalagasy is adapted from Babakoto,
 * packages/malagasy-text/src/malagasy_text/normalizer.py
 * https://github.com/colombefioren/BABAKOTO
 * Copyright 2026 The Babakoto contributors. Licensed under the Apache License, Version 2.0
 * (see LICENSES/Apache-2.0.txt).
 * Changes: ported to TypeScript; reads units glued to a number ("5km"), "1.000,50", "0.125" and
 * +261 phone numbers; separates words from the letters around them; "M" needs its dot.
 */
import { digitsToWords, numberToWords } from "./numbers";

const MONTHS =
  "Janoary Febroary Martsa Aprily Mey Jona Jolay Aogositra Septambra Oktobra Novambra Desambra".split(
    " ",
  );

const SUFFIXES: Record<string, string> = {
  "%": "isan-jato",
  "°C": "degre selsiosy",
  Ar: "ariary",
  Ariary: "ariary",
  MGA: "ariary",
  km: "kilaometatra",
  kg: "kilao",
};

// JavaScript's \b only knows ASCII letters, so word edges are spelled out.
const START = String.raw`(?<![\p{L}\p{N}_])`;
const END = String.raw`(?![\p{L}\p{N}_])`;

// "1.000.000", "12 500,5", "3,5" or "42": groups of three after a dot or a space are thousands.
const NUMBER = String.raw`[1-9]\d{0,2}(?:\.\d{3})+(?!\d)(?:,\d+)?|[1-9]\d{0,2}(?:[ \u00a0\u202f]\d{3})+(?!\d)(?:,\d+)?|\d+(?:[.,]\d+)?`;
const MAX_NUMBER_LENGTH = 15;

const PHONE = /(?<!\d)(?:\+261[ .]?|0)([23]\d[ .]?\d{2}[ .]?\d{3}[ .]?\d{2})(?!\d)/g;
const DATE = /(?<!\d)(\d{1,2})\/(\d{1,2})\/(\d{4})(?!\d)/g;
const TIME = new RegExp(String.raw`(?<!\d)(\d{1,2})(?:[hH](\d{2})?|:(\d{2}))${END}`, "gu");
const CURRENCY_FIRST = new RegExp(String.raw`${START}Ar\s*(${NUMBER})`, "gu");
const LETTER_DIGIT_EDGE = /(?<=\p{L})(?=\d)|(?<=\d)(?=\p{L})/gu;
const QUANTITY = new RegExp(
  String.raw`(${NUMBER})(?:\s*(%|°C|(?:Ariary|Ar|MGA|km|kg)${END}))?`,
  "gu",
);

const ABBREVIATIONS: [RegExp, string][] = [
  [new RegExp(String.raw`${START}Dr${END}\.?`, "gu"), "Dokotera"],
  [new RegExp(String.raw`${START}Mme${END}\.?`, "gu"), "Ramatoa"],
  [new RegExp(String.raw`${START}(?:M\.|Mr${END}\.?)(?=\s)`, "gu"), "Andriamatoa"],
  [new RegExp(String.raw`${START}etc\.`, "gu"), "sy ny sisa"],
  [new RegExp(String.raw`${START}[nN]°\s*`, "gu"), "laharana "],
];

function readNumber(token: string): string {
  const compact = token.replace(/\s/g, "");
  // Too long to be a quantity, and Number() would lose digits.
  if (compact.length > MAX_NUMBER_LENGTH) return digitsToWords(compact);
  const plain = /^[1-9]\d{0,2}(?:\.\d{3})+(?:,|$)/.test(compact)
    ? compact.replaceAll(".", "")
    : compact;
  const [whole, fraction] = plain.split(/[.,]/);
  const words = numberToWords(Number(whole));
  return fraction ? `${words} faingo ${digitsToWords(fraction)}` : words;
}

/**
 * Rewrites numbers, Ariary amounts, percentages, dates, times, phone numbers, units and common
 * abbreviations as Malagasy words. Other text, French included, is left as it is.
 */
export function normalizeMalagasy(text: string): string {
  let result = text
    .normalize("NFC")
    .replace(/[’‘]/g, "'")
    .replace(PHONE, (_, local: string) => digitsToWords(`0${local}`))
    .replace(DATE, (match, day: string, month: string, year: string) => {
      const monthName = MONTHS[Number(month) - 1];
      if (!monthName || Number(day) < 1 || Number(day) > 31) return match;
      return `${numberToWords(Number(day))} ${monthName} ${numberToWords(Number(year))}`;
    })
    .replace(TIME, (match, hour: string, afterH?: string, afterColon?: string) => {
      const minute = Number(afterH ?? afterColon ?? 0);
      if (Number(hour) > 23 || minute > 59) return match;
      const spokenHour = `ora ${numberToWords(Number(hour))}`;
      return minute ? `${spokenHour} sy minitra ${numberToWords(minute)}` : spokenHour;
    })
    .replace(CURRENCY_FIRST, "$1 Ar")
    .replace(LETTER_DIGIT_EDGE, " ")
    .replace(QUANTITY, (_, number: string, suffix?: string) =>
      suffix ? `${readNumber(number)} ${SUFFIXES[suffix]}` : readNumber(number),
    );
  for (const [pattern, spoken] of ABBREVIATIONS) result = result.replace(pattern, spoken);
  return result
    .replaceAll("&", " sy ")
    .replace(/[^\S\n]+/g, " ")
    .trim();
}

const CLOCK = String.raw`\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?`;
const CLOCK_RANGE = String.raw`${CLOCK}\s*-+>\s*${CLOCK}`;
const TIMESTAMP = new RegExp(String.raw`\[\s*(?:${CLOCK_RANGE}|${CLOCK})\s*\]|${CLOCK_RANGE}`, "g");
// Credits Whisper learned from subtitle files and emits over silence.
const SUBTITLE_CREDITS =
  /sous-titr(?:es|age)\b[^.\n]{0,60}?(?:amara\.org|société radio-canada|st['’]\s?\d+)\.?/giu;
// Six or more copies in a row is a decoder loop; people do say a word two to four times.
const DECODER_LOOP =
  /(?<![\p{L}\p{N}])(\p{L}[^\n\d]{0,59}?)(?:[\s,.!?…]+\1(?![\p{L}\p{N}])){5,}/giu;

/**
 * Removes speech-to-text artifacts from a French or Malagasy transcript. Sound cues such as
 * "[mozika]" are kept, because deaf readers need them.
 */
export function cleanTranscript(text: string): string {
  return text
    .normalize("NFC")
    .replace(/<\|[^|>]*\|>/g, " ")
    .replace(/```\w*/g, " ")
    .replace(TIMESTAMP, " ")
    .replace(SUBTITLE_CREDITS, " ")
    .replace(/^\s*transcription\s*:/i, " ")
    .replace(DECODER_LOOP, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

// The mgvoca model takes one sentence of up to about 500 letters per call.
const MAX_SENTENCE_LENGTH = 500;
const SENTENCE_PIECE = new RegExp(
  String.raw`\S.{0,${MAX_SENTENCE_LENGTH - 2}}(?=\s|$)|\S{1,${MAX_SENTENCE_LENGTH - 1}}`,
  "gu",
);

/** Splits text into normalized sentences, each ready for one call to the Malagasy TTS model. */
export function toMalagasySpeech(text: string): string[] {
  const speakable = text
    .replace(/\[[^\]\n]*\]/g, " ")
    .replace(/[*_#`]|\p{Extended_Pictographic}|\ufe0f|\u200d/gu, "");
  return normalizeMalagasy(speakable)
    .split(/(?<=[.!?…])\s+|\n+/)
    .flatMap((sentence) => sentence.match(SENTENCE_PIECE) ?? [])
    .filter((sentence) => /\p{L}/u.test(sentence))
    .map((sentence) => sentence.replace(/[\s,;:]+$/, ""))
    .map((sentence) => (/[.!?…]$/.test(sentence) ? sentence : `${sentence}.`));
}
