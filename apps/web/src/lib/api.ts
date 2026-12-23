import type { Language, LiveSummary } from "@blablascreen/ai-core";
import { getSettings } from "./settings";

export class ApiError extends Error {
  override name = "ApiError";
  constructor(readonly status: number) {
    super(`The API answered ${status}`);
  }
}

/** Says why an AI request failed, in words for the user. */
export const explain = (error: unknown) =>
  error instanceof ApiError && error.status === 503
    ? "Quota gratuit atteint, ou clé absente ou refusée. Vous pouvez ajouter la vôtre dans Réglages."
    : "Le service d'IA ne répond pas.";

async function post<T>(path: string, body: FormData | object, signal?: AbortSignal): Promise<T> {
  const { groqKey, geminiKey } = getSettings();
  const headers = new Headers();
  if (groqKey) headers.set("x-groq-key", groqKey);
  if (geminiKey) headers.set("x-gemini-key", geminiKey);
  const response = await fetch(`/api/${path}`, {
    method: "POST",
    headers,
    body: body instanceof FormData ? body : JSON.stringify(body),
    signal,
  });
  if (!response.ok) throw new ApiError(response.status);
  return response.json() as Promise<T>;
}

export async function transcribeAudio(audio: Blob, language: Language, context: string) {
  const form = new FormData();
  form.set("audio", audio);
  form.set("language", language);
  form.set("context", context);
  return (await post<{ text: string }>("transcribe", form)).text;
}

export const summarize = (transcript: string, durationSeconds: number, language: Language) =>
  post<LiveSummary>("summarize", { transcript, durationSeconds, language });

export async function suggestPhrases(
  keywords: string,
  language: Language,
  context: string,
  signal: AbortSignal,
) {
  const body = { keywords, language, context };
  return (await post<{ candidates: string[] }>("phrase", body, signal)).candidates;
}
