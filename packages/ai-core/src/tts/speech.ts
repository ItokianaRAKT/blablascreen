import { toMalagasySpeech } from "../malagasy/normalizer";

// Chrome forgets to report the end of an utterance that nothing refers to.
let spoken: SpeechSynthesisUtterance | undefined;

/** Speaks French with the browser's own voice. Resolves once it is done or cancelled. */
export function speakFrench(text: string, rate = 1, onStart?: () => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "fr-FR";
    utterance.rate = rate;
    // Offline, Chrome could still pick a voice that speaks from its server.
    if (navigator.onLine === false) {
      const voices = window.speechSynthesis.getVoices();
      utterance.voice =
        voices.find(({ localService, lang }) => localService && lang.startsWith("fr")) ?? null;
    }
    utterance.onstart = () => onStart?.();
    spoken = utterance;
    utterance.onend = () => resolve();
    utterance.onerror = ({ error }) =>
      error === "canceled" || error === "interrupted"
        ? resolve()
        : reject(new Error(`Speech synthesis failed: ${error}`));
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(spoken);
  });
}

/** Hugging Face repository of the Malagasy voice (Apache-2.0, 21 MB, runs on the CPU). */
export const MALAGASY_TTS_MODEL = "darioooooo0o/malagasy-tts-mgvoca";

export interface SpeechAudio {
  samples: Float32Array;
  sampleRate: number;
}

/** What an ONNX runtime wrapper around MALAGASY_TTS_MODEL must provide. */
export interface MalagasyTtsModel {
  /** @param sentence One normalized sentence, punctuated and of at most 500 characters. */
  synthesize(sentence: string): Promise<SpeechAudio>;
}

/** Yields the audio sentence by sentence, so that playback can start after the first one. */
export async function* synthesizeMalagasy(
  model: MalagasyTtsModel,
  text: string,
): AsyncGenerator<SpeechAudio> {
  for (const sentence of toMalagasySpeech(text)) yield model.synthesize(sentence);
}
