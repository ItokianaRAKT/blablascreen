/**
 * Free-tier models, checked against the providers' documentation on 2026-12-23.
 * Groq shut down llama-3.3-70b-versatile and llama-3.1-8b-instant on 2026-08-16, and Google
 * retired gemini-2.5-flash on 2026-12-01. These are the replacements each provider recommends.
 */
export const MODELS = {
  groqTranscription: "whisper-large-v3-turbo",
  groqSummary: "openai/gpt-oss-120b",
  groqFast: "openai/gpt-oss-20b",
  gemini: "gemini-3.5-flash-lite",
} as const;
