import { expect, it } from "vitest";
import { toSrt } from "./srt";
import type { Segment } from "./transcript";

const segment = (startedAt: number, text: string, seconds = 8.5): Segment => ({
  id: String(startedAt),
  speaker: "other",
  language: "fr",
  startedAt,
  text,
  seconds,
  overlaps: true,
  isFinal: true,
});

it("times cues from the start, without overlaps, silences or repeated words", () => {
  const start = 1_000_000;
  const segments = [
    segment(start + 3_600_000, "Bonjour à tous."),
    segment(start + 3_608_000, ""),
    segment(start + 3_608_100, "tous. On commence."),
  ];
  expect(toSrt(segments, start)).toBe(`1
01:00:00,000 --> 01:00:08,100
Bonjour à tous.

2
01:00:08,100 --> 01:00:16,600
On commence.
`);
});

it("cuts long speech into short cues that follow each other", () => {
  const text = "mot ".repeat(60).trim();
  const cues = toSrt([segment(0, text, 9)], 0)
    .trim()
    .split("\n\n");
  expect(cues).toHaveLength(3);
  expect(cues.map((cue) => cue.split("\n")[2]!.length <= 84)).toEqual([true, true, true]);
  expect(cues[0]).toContain("00:00:00,000 --> ");
  expect(cues[2]).toContain("--> 00:00:09,000");
  expect(toSrt([], 0)).toBe("");
});
