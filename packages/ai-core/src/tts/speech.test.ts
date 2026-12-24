import { afterEach, expect, it, vi } from "vitest";
import { speakFrench, synthesizeMalagasy } from "./speech";

afterEach(() => vi.unstubAllGlobals());

it("gives the Malagasy model one normalized sentence at a time", async () => {
  const synthesize = vi.fn(async (sentence: string) => ({
    samples: new Float32Array(sentence.length),
    sampleRate: 24_000,
  }));
  const speech = synthesizeMalagasy({ synthesize }, "Salama! Mila 5 kg aho");

  expect((await speech.next()).value).toMatchObject({ sampleRate: 24_000 });
  expect(synthesize.mock.calls).toEqual([["Salama!"]]);
  await speech.next();
  expect(synthesize).toHaveBeenLastCalledWith("Mila dimy kilao aho.");
  expect((await speech.next()).done).toBe(true);
});

it("speaks French with the browser and settles when speech ends, stops or fails", async () => {
  class Utterance {
    lang = "";
    onstart?: () => void;
    onend?: () => void;
    onerror?: (event: { error: string }) => void;
    constructor(readonly text: string) {}
  }
  const speak = vi.fn<(utterance: Utterance) => void>();
  vi.stubGlobal("SpeechSynthesisUtterance", Utterance);
  vi.stubGlobal("window", { speechSynthesis: { speak, cancel: vi.fn() } });

  const onStart = vi.fn();
  speak.mockImplementationOnce((utterance) => {
    utterance.onstart?.();
    utterance.onend?.();
  });
  await speakFrench("Bonjour", 0.8, onStart);
  expect(onStart).toHaveBeenCalledOnce();
  expect(speak.mock.calls[0]![0]).toMatchObject({ text: "Bonjour", lang: "fr-FR", rate: 0.8 });

  speak.mockImplementationOnce((utterance) => utterance.onerror?.({ error: "interrupted" }));
  await speakFrench("Bonjour");

  speak.mockImplementationOnce((utterance) => utterance.onerror?.({ error: "network" }));
  await expect(speakFrench("Bonjour")).rejects.toThrow("network");
});

it("speaks French with a voice of the device when offline", async () => {
  class Utterance {
    voice: object | null = null;
    onend?: () => void;
  }
  const speak = vi.fn<(utterance: Utterance) => void>((utterance) => utterance.onend?.());
  const voices = [
    { lang: "fr-FR", localService: false },
    { lang: "en-US", localService: true },
    { lang: "fr_FR", localService: true },
  ];
  vi.stubGlobal("SpeechSynthesisUtterance", Utterance);
  vi.stubGlobal("window", { speechSynthesis: { speak, cancel: vi.fn(), getVoices: () => voices } });

  vi.stubGlobal("navigator", { onLine: false });
  await speakFrench("Bonjour");
  expect(speak.mock.calls[0]![0].voice).toBe(voices[2]);

  vi.stubGlobal("navigator", { onLine: true });
  await speakFrench("Bonjour");
  expect(speak.mock.calls[1]![0].voice).toBeNull();
});
