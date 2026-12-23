export { buildPhrases, type BuildPhrasesInput } from "./aac/phrase-builder";
export { MuteSwitch } from "./audio/mute";
export { recordChunks, type RecorderOptions } from "./audio/recorder";
export { ApiError, createClient, explain } from "./client";
export type { Message, Session } from "./conversation/session";
export * from "./conversation/session-text";
export { toSrt } from "./conversation/srt";
export * from "./conversation/transcript";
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
