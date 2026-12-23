/*
 * Adapted from mg-voca, mg_text.py (phonemize, word_stress)
 * https://huggingface.co/darioooooo0o/malagasy-tts-mgvoca
 * Licensed under the Apache License, Version 2.0 (see LICENSES/Apache-2.0.txt).
 * Changes: ported to TypeScript; numbers are left to normalizeMalagasy.
 * shortcut: upstream also respells about 50 French and English words ("merci" as "mersy"), with no
 * native review; port that table if loanwords sound wrong.
 */
const PUNCTUATION = `,.?!;:"'()—…`;
const VOWELS = "aeiyoôu";
const LETTERS = `bdfghjklmnñprstvzcqwx${VOWELS}`;
// The position of a symbol is its id in the model, so this order must not change.
const SYMBOLS = ["<pad>", "<bos>", "<eos>", "<sp>", "<unk>", ...PUNCTUATION, ...LETTERS];
const BOS = 1;
const EOS = 2;
const SPACE = 3;
const FIRST_LETTER = SYMBOLS.indexOf("b");

const WORD_OR_MARK = new RegExp(String.raw`\p{L}+(?:['-]\p{L}+)*|[${PUNCTUATION}]`, "gu");

function readLetter(char: string): { letter: string; stressed: boolean } {
  if (char === "ç") return { letter: "s", stressed: false };
  if (char === "ŋ") return { letter: "ñ", stressed: false };
  const [base = "", ...marks] = char.normalize("NFD");
  // A grave accent marks stress in Malagasy. So does an acute one, except in the French "é".
  const stressed = marks.includes("\u0300") || (marks.includes("\u0301") && base !== "e");
  return { letter: LETTERS.includes(char) ? char : base, stressed };
}

/** Index of the stressed letter when no accent marks it, or -1 for a one-syllable word. */
function findStress(letters: string[]): number {
  const vowels = letters.flatMap((letter, index) => (VOWELS.includes(letter) ? [index] : []));
  if (vowels.length < 2) return -1;
  const weakEnding = vowels.length > 2 && /(?:ka|tra|na)$/.test(letters.join(""));
  return vowels.at(weakEnding ? -3 : -2)!;
}

/** Turns one normalized sentence into the letter ids and stress flags the voice model reads. */
export function toMgvocaTokens(sentence: string): { tokens: number[]; stress: number[] } {
  const tokens = [BOS];
  const stress = [0];
  const push = (token: number, stressed = false) => {
    tokens.push(token);
    stress.push(stressed ? 1 : 0);
  };

  const text = sentence
    .normalize("NFC")
    .toLowerCase()
    .replace(/[“”„«»]/g, '"')
    .replace(/[–―]|\s-\s/g, "—");
  for (const [word] of text.matchAll(WORD_OR_MARK)) {
    if (PUNCTUATION.includes(word)) {
      const mark = SYMBOLS.indexOf(word);
      if (tokens.at(-1) !== mark) push(mark);
      continue;
    }
    if (tokens.at(-1)! >= FIRST_LETTER) push(SPACE);
    const letters = [...word].map(readLetter).filter(({ letter }) => LETTERS.includes(letter));
    const marked = letters.some(({ stressed }) => stressed);
    const natural = marked ? -1 : findStress(letters.map(({ letter }) => letter));
    letters.forEach(({ letter, stressed }, index) =>
      push(SYMBOLS.indexOf(letter), stressed || index === natural),
    );
  }
  push(EOS);
  return { tokens, stress };
}
