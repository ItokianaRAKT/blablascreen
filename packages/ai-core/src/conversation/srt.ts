import { withoutRepeats, type Segment } from "./transcript";

// Two lines of 42 characters, the usual limit of subtitles.
const MAX_CUE_LENGTH = 84;

/** Milliseconds to "01:02:03,456". */
const timestamp = (ms: number) =>
  new Date(Math.max(ms, 0)).toISOString().slice(11, 23).replace(".", ",");

function splitText(text: string): string[] {
  const parts: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = parts.at(-1);
    if (last !== undefined && last.length + word.length < MAX_CUE_LENGTH) {
      parts[parts.length - 1] = `${last} ${word}`;
    } else parts.push(word);
  }
  return parts;
}

/**
 * Writes subtitles timed from `startedAt`, on the clock of the segments. A long segment becomes
 * several cues, each on screen for a time that matches its length.
 */
export function toSrt(segments: Segment[], startedAt: number): string {
  const spoken = withoutRepeats(segments);
  return spoken
    .flatMap((segment, index) => {
      const next = spoken[index + 1]?.startedAt ?? Infinity;
      const end = Math.min(segment.startedAt + segment.seconds * 1000, next);
      const parts = splitText(segment.text);
      const msPerLetter = (end - segment.startedAt) / parts.join("").length;
      let from = segment.startedAt;
      return parts.map((text) => {
        const cue = { from, to: from + text.length * msPerLetter, text };
        from = cue.to;
        return cue;
      });
    })
    .map(
      ({ from, to, text }, index) =>
        `${index + 1}\n${timestamp(from - startedAt)} --> ${timestamp(to - startedAt)}\n${text}\n`,
    )
    .join("\n");
}
