import { cleanTranscript } from "../malagasy/normalizer";
import { askGemini } from "../providers/gemini";
import { transcribeWithGroq } from "../providers/groq";
import type { AiKeys } from "../providers/key-rotator";
import type { Language } from "../types";

// Gemini refuses requests over 20 MB, and Groq files over 25 MB.
const MAX_BASE64_LENGTH = 15_000_000;
// Whisper reads at most 224 tokens of prompt.
const MAX_CONTEXT_LENGTH = 400;

/** Accepted audio types, with the file extension Groq needs and the type Gemini knows. */
const AUDIO_TYPES = new Map([
  ["audio/webm", { extension: "webm", gemini: "audio/webm" }],
  ["audio/ogg", { extension: "ogg", gemini: "audio/ogg" }],
  ["audio/wav", { extension: "wav", gemini: "audio/wav" }],
  ["audio/mpeg", { extension: "mp3", gemini: "audio/mpeg" }],
  // What Safari records.
  ["audio/mp4", { extension: "mp4", gemini: "audio/m4a" }],
]);

const MALAGASY_PROMPT =
  "Transcribe the Malagasy speech word for word in standard Malagasy spelling. " +
  "Keep French words as spoken. Do not translate, explain or add timestamps. " +
  "The audio may be compressed or noisy: never invent words. If nobody speaks, return nothing.";

export interface TranscribeInput {
  /** A complete audio file in base64, without the "data:" prefix. */
  audioBase64: string;
  /** Such as "audio/webm;codecs=opus". */
  mimeType: string;
  language: Language;
  /** The end of the previous transcript, which helps with names and cut sentences. */
  context?: string;
}

/** Transcribes one audio chunk. Returns an empty string when nobody speaks. */
export async function transcribe(keys: AiKeys, input: TranscribeInput): Promise<string> {
  const { audioBase64, language } = input;
  const mimeType = input.mimeType.split(";")[0]!.trim().toLowerCase();
  const type = AUDIO_TYPES.get(mimeType);
  if (!type) throw new TypeError(`Unsupported audio type: ${mimeType}`);
  if (!audioBase64) throw new TypeError("Audio is empty");
  if (audioBase64.length > MAX_BASE64_LENGTH) throw new RangeError("Audio is too large");

  const context = input.context?.trim().slice(-MAX_CONTEXT_LENGTH);

  if (language === "fr") {
    const bytes = Uint8Array.from(atob(audioBase64), (char) => char.charCodeAt(0));
    const file = new File([bytes], `audio.${type.extension}`, { type: mimeType });
    return cleanTranscript(await transcribeWithGroq(keys.groq, file, "fr", context));
  }

  const system = context
    ? `${MALAGASY_PROMPT}\nPrevious words, for context only, do not repeat them: ${context}`
    : MALAGASY_PROMPT;
  const audio = { inlineData: { mimeType: type.gemini, data: audioBase64 } };
  return cleanTranscript(await askGemini(keys.gemini, system, [audio]));
}
