export { buildPhrases, type BuildPhrasesInput } from "./aac/phrase-builder";
export { cleanTranscript, normalizeMalagasy, toMalagasySpeech } from "./malagasy/normalizer";
export {
  createAiKeys,
  NoKeyAvailableError,
  ProviderError,
  type AiKeys,
} from "./providers/key-rotator";
export { toMgvocaTokens } from "./tts/mgvoca";
export { transcribe, type TranscribeInput } from "./stt/transcriber";
export { summarizeLive, type LiveSummary, type SummarizeInput } from "./summary/live-summarizer";
export {
  MALAGASY_TTS_MODEL,
  speakFrench,
  synthesizeMalagasy,
  type MalagasyTtsModel,
  type SpeechAudio,
} from "./tts/speech";
export type { Language } from "./types";
