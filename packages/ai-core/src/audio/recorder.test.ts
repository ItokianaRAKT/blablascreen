import { expect, it } from "vitest";
import { isSpeech } from "./recorder";

const tone = (volume: number) =>
  Float32Array.from({ length: 2048 }, (_, i) => volume * Math.sin(i / 10));

it("tells speech from a quiet room", () => {
  expect(isSpeech(new Float32Array(2048))).toBe(false);
  expect(isSpeech(tone(0.005))).toBe(false);
  expect(isSpeech(tone(0.05))).toBe(true);
});
