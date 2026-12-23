import type { Language } from "../types";

/** A stretch of speech. Its text may be replaced by a better one, under the same id. */
export interface Segment {
  id: string;
  /** "me" is the user, through the app's voice. */
  speaker: "me" | "other";
  language: Language;
  /** In milliseconds, on one clock for the whole list. Segments are kept in this order. */
  startedAt: number;
  text: string;
  /** How long it took to say. */
  seconds: number;
  /** The audio starts before the end of the previous one, so words may be repeated. */
  overlaps: boolean;
  /** False while a better text is expected. */
  isFinal: boolean;
}

export interface Bubble {
  id: string;
  speaker: Segment["speaker"];
  startedAt: number;
  text: string;
  isFinal: boolean;
}

const BUBBLE_SECONDS = 24;
const MAX_REPEATED_WORDS = 6;

/** Replaces the segment with the same id, or adds it where it was said: answers come late. */
export function upsert(segments: Segment[], segment: Segment): Segment[] {
  if (segments.some(({ id }) => id === segment.id)) {
    return segments.map((other) => (other.id === segment.id ? segment : other));
  }
  const last = segments.findLastIndex(({ startedAt }) => startedAt <= segment.startedAt);
  return segments.toSpliced(last + 1, 0, segment);
}

const words = (text: string) => text.split(/\s+/).filter(Boolean);
const bare = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/**
 * Removes from `text` the first words that repeat the end of `previous`.
 * shortcut: a word cut in half at the edge does not match and shows twice; compare letters instead
 * if real Malagasy recordings show it often.
 */
export function dropRepeated(previous: string, text: string): string {
  const before = words(previous).slice(-MAX_REPEATED_WORDS).map(bare);
  const after = words(text);
  const start = after.slice(0, MAX_REPEATED_WORDS).map(bare);
  for (let count = Math.min(before.length, start.length); count > 0; count--) {
    if (before.slice(-count).join(" ") === start.slice(0, count).join(" ")) {
      return after.slice(count).join(" ");
    }
  }
  return text;
}

/** The segments that hold words, without those that repeat the end of the previous one. */
export function withoutRepeats(segments: Segment[]): Segment[] {
  const clean: Segment[] = [];
  let previous = "";
  for (const segment of segments) {
    const text = segment.overlaps ? dropRepeated(previous, segment.text) : segment.text;
    if (!text) continue;
    // A reply is not in the recordings, so nothing repeats it.
    previous = segment.speaker === "me" ? "" : segment.text;
    clean.push({ ...segment, text });
  }
  return clean;
}

/** Groups short segments into bubbles that are comfortable to read. */
export function toBubbles(segments: Segment[]): Bubble[] {
  const bubbles: (Bubble & { seconds: number })[] = [];
  for (const { id, speaker, startedAt, text, seconds, isFinal } of withoutRepeats(segments)) {
    const last = bubbles.at(-1);
    if (
      last?.speaker === "other" &&
      speaker === "other" &&
      last.seconds + seconds <= BUBBLE_SECONDS
    ) {
      last.text += ` ${text}`;
      last.seconds += seconds;
      last.isFinal &&= isFinal;
    } else bubbles.push({ id, speaker, startedAt, text, seconds, isFinal });
  }
  return bubbles;
}

export const toText = (segments: Segment[]) =>
  toBubbles(segments)
    .map(({ speaker, text }) => (speaker === "me" ? `Moi : ${text}` : text))
    .join("\n");

const REPLY_WORDS_PER_SECOND = 2.5;

/** What the app's voice starts to say now for the user. */
export const newReply = (text: string, language: Language): Segment => ({
  id: crypto.randomUUID(),
  speaker: "me",
  language,
  startedAt: performance.now(),
  text,
  // An ordinary pace, so that replies do not change the pace measured for the others.
  seconds: words(text).length / REPLY_WORDS_PER_SECOND,
  overlaps: false,
  isFinal: true,
});

/** Turns the clock of performance.now() into milliseconds since 1970. */
export const toDate = (startedAt: number) => Math.round(performance.timeOrigin + startedAt);

export const countWords = (text: string) => words(text).length;

export const totalSeconds = (segments: Segment[]) =>
  segments.reduce((total, { text, seconds }) => total + (text ? seconds : 0), 0);

/** The last segments that fit in `seconds` of speech. */
export function lastSeconds(segments: Segment[], seconds: number): Segment[] {
  let left = seconds;
  const start = segments.findLastIndex((segment) => (left -= segment.seconds) <= 0);
  return segments.slice(Math.max(start, 0));
}

/** What the others said before the segment with this id. */
export function heardBefore(segments: Segment[], id: string): Segment[] {
  const index = segments.findIndex((segment) => segment.id === id);
  return segments
    .slice(0, index < 0 ? undefined : index)
    .filter(({ speaker }) => speaker === "other");
}
