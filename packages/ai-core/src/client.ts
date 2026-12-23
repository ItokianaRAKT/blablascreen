import type { LiveSummary } from "./summary/live-summarizer";
import type { Language } from "./types";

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

export interface ClientConfig {
  /** Where the web app runs, without a final slash. Empty on the web app itself. */
  serverUrl?: string;
  groqKey: string;
  geminiKey: string;
}

/** Calls the web app's API routes. The config is read again for each request. */
export function createClient(getConfig: () => ClientConfig) {
  async function post<T>(path: string, body: FormData | object, signal?: AbortSignal): Promise<T> {
    const { serverUrl = "", groqKey, geminiKey } = getConfig();
    const headers = new Headers();
    if (groqKey) headers.set("x-groq-key", groqKey);
    if (geminiKey) headers.set("x-gemini-key", geminiKey);
    const response = await fetch(`${serverUrl}/api/${path}`, {
      method: "POST",
      headers,
      body: body instanceof FormData ? body : JSON.stringify(body),
      signal,
    });
    if (!response.ok) throw new ApiError(response.status);
    return response.json() as Promise<T>;
  }

  return {
    async transcribeAudio(audio: Blob, language: Language, context: string) {
      const form = new FormData();
      form.set("audio", audio);
      form.set("language", language);
      form.set("context", context);
      return (await post<{ text: string }>("transcribe", form)).text;
    },
    summarize: (transcript: string, durationSeconds: number, language: Language) =>
      post<LiveSummary>("summarize", { transcript, durationSeconds, language }),
    async suggestPhrases(
      keywords: string,
      language: Language,
      context: string,
      signal: AbortSignal,
    ) {
      const body = { keywords, language, context };
      return (await post<{ candidates: string[] }>("phrase", body, signal)).candidates;
    },
  };
}
