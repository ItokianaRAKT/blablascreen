import type { MuteSwitch } from "@blablascreen/ai-core";

// The Web Speech API is missing from TypeScript's DOM types.
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

export interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}

type RecognitionConstructor = new () => Recognition;

const RESTART_MS = 300;
const HARMLESS_ERRORS = ["no-speech", "aborted"];

export function findRecognition(): RecognitionConstructor | undefined {
  const scope = window as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

export interface RecognitionOptions {
  /** Off, the browser stops after each sentence and is started again. */
  continuous: boolean;
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onFailure: () => void;
}

/** Streams French speech as text until `signal` aborts or the browser gives up. */
export function recognizeFrench(
  Recognition: RecognitionConstructor,
  { continuous, onInterim, onFinal, onFailure }: RecognitionOptions,
  mute: MuteSwitch,
  signal: AbortSignal,
) {
  const recognition = new Recognition();
  recognition.lang = "fr-FR";
  recognition.continuous = continuous;
  recognition.interimResults = true;

  let interim = "";
  let failed = false;
  let isRunning = false;
  function start() {
    if (isRunning || mute.isMuted || signal.aborted) return;
    isRunning = true;
    recognition.start();
  }
  recognition.onresult = ({ resultIndex, results }) => {
    interim = "";
    for (const result of Array.from(results).slice(resultIndex)) {
      const text = result[0].transcript.trim();
      if (!result.isFinal) interim = `${interim} ${text}`.trim();
      else if (text) onFinal(text);
    }
    onInterim(interim);
  };
  recognition.onerror = ({ error }) => {
    if (!HARMLESS_ERRORS.includes(error)) failed = true;
  };
  recognition.onend = () => {
    isRunning = false;
    // Browsers stop by themselves after a while, sometimes in the middle of a sentence.
    if (interim) onFinal(interim);
    interim = "";
    onInterim("");
    if (signal.aborted) return;
    if (failed) onFailure();
    else setTimeout(start, RESTART_MS);
  };
  signal.addEventListener("abort", () => recognition.stop());
  mute.addEventListener("change", () => (mute.isMuted ? recognition.stop() : start()), { signal });
  start();
}
