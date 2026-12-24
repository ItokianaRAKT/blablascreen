import {
  type Language,
  MALAGASY_TTS_MODEL,
  type MuteSwitch,
  speakFrench,
  synthesizeMalagasy,
  toMgvocaTokens,
} from "@blablascreen/ai-core";
import type { InferenceSession } from "onnxruntime-web/wasm";
import { useRef, useState } from "react";
import { getSettings } from "./settings";

// Pinned, because the token ids must match this exact model.
const REVISION = "9474e447c0a9b63b44fea19e833f2999038738bf";
const MODEL_URL = `https://huggingface.co/${MALAGASY_TTS_MODEL}/resolve/${REVISION}/onnx/mgvoca.onnx`;
const SAMPLE_RATE = 24_000;

let voice: Promise<InferenceSession> | undefined;

const openCache = () => caches.open("malagasy-voice");

export const isVoiceCached = async () => Boolean(await (await openCache()).match(MODEL_URL));

/** Downloads the Malagasy voice (21 MB) once, then keeps it in the browser. */
async function cacheVoice(): Promise<Response> {
  const cache = await openCache();
  if (!(await cache.match(MODEL_URL))) await cache.add(MODEL_URL);
  return (await cache.match(MODEL_URL))!;
}

/** Gets the voice ready. The browser then has all it needs to speak offline. */
export function loadVoice(): Promise<InferenceSession> {
  voice ??= (async () => {
    const { InferenceSession } = await import("onnxruntime-web/wasm");
    return InferenceSession.create(await (await cacheVoice()).arrayBuffer());
  })().catch((error: unknown) => {
    voice = undefined;
    throw error;
  });
  return voice;
}

async function synthesize(session: InferenceSession, sentence: string, rate: number) {
  const { Tensor } = await import("onnxruntime-web/wasm");
  const { tokens, stress } = toMgvocaTokens(sentence);
  const ids = (values: number[]) =>
    new Tensor("int64", BigInt64Array.from(values, BigInt), [1, values.length]);
  const float = (value: number) => new Tensor("float32", [value], [1]);
  const { audio } = await session.run({
    tokens: ids(tokens),
    stress: ids(stress),
    voice: new Tensor("int64", [0n], [1]),
    speed: float(rate),
    pitch_shift: float(0),
    pitch_range: float(1),
  });
  return { samples: audio!.data as Float32Array, sampleRate: SAMPLE_RATE };
}

async function speakMalagasy(
  text: string,
  rate: number,
  onStart: () => void,
  signal: AbortSignal,
): Promise<void> {
  // Created before any wait, while the browser still sees the user's tap.
  const context = new AudioContext();
  try {
    const session = await loadVoice();
    const model = { synthesize: (sentence: string) => synthesize(session, sentence, rate) };
    for await (const { samples, sampleRate } of synthesizeMalagasy(model, text)) {
      if (signal.aborted) return;
      onStart();
      const buffer = context.createBuffer(1, samples.length, sampleRate);
      buffer.copyToChannel(new Float32Array(samples), 0);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      await new Promise<void>((resolve) => {
        source.onended = () => resolve();
        signal.addEventListener("abort", () => source.stop(), { once: true });
        source.start();
      });
    }
  } finally {
    void context.close();
  }
}

export type SpeechState = "idle" | "loading" | "speaking";

/** Speaks one text at a time, with the microphone muted. A new one replaces the one being spoken. */
export function useSpeech(mute: MuteSwitch) {
  const [state, setState] = useState<SpeechState>("idle");
  const [error, setError] = useState("");
  const running = useRef<AbortController>(null);

  function stop() {
    running.current?.abort();
    running.current = null;
    mute.set(false);
    window.speechSynthesis?.cancel();
    setState("idle");
  }

  /** Resolves to whether the text was said to its end. */
  async function speak(text: string, language: Language, onStart?: () => void): Promise<boolean> {
    stop();
    const controller = new AbortController();
    running.current = controller;
    setError("");
    setState("loading");
    const { speechRate } = getSettings();
    let isDone = false;
    const start = () => {
      if (mute.isMuted || running.current !== controller) return;
      mute.set(true);
      setState("speaking");
      onStart?.();
    };
    try {
      if (language === "fr") {
        await speakFrench(text, speechRate, start);
      } else {
        await speakMalagasy(text, speechRate, start, controller.signal);
      }
      isDone = !controller.signal.aborted;
    } catch {
      if (running.current === controller) {
        setError(
          language === "fr"
            ? "La voix française de ce navigateur ne répond pas."
            : "La voix malgache n'a pas pu être chargée. Vérifiez la connexion.",
        );
      }
    }
    if (running.current === controller) {
      mute.set(false);
      setState("idle");
    }
    return isDone;
  }

  return { state, error, speak, stop };
}
