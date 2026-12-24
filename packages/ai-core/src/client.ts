import type { Session } from "./conversation/session";
import type { LiveSummary } from "./summary/live-summarizer";
import type { Language } from "./types";

export class ApiError extends Error {
  override name = "ApiError";
  constructor(readonly status: number) {
    super(`The API answered ${status}`);
  }
}

/** Says why an AI request failed, in words for the user. */
export function explain(error: unknown): string {
  const status = error instanceof ApiError ? error.status : undefined;
  if (status === 429) {
    return "Trop de demandes en une heure. Réessayez plus tard, connectez-vous ou ajoutez votre clé dans Réglages.";
  }
  if (status === 503) {
    return "Quota gratuit atteint, ou clé absente ou refusée. Vous pouvez ajouter la vôtre dans Réglages.";
  }
  return "Le service d'IA ne répond pas.";
}

export interface ClientConfig {
  /** Where the web app runs, without a final slash. Empty on the web app itself. */
  serverUrl?: string;
  groqKey: string;
  geminiKey: string;
  /** Signs the extension in. The web app has a cookie instead. */
  accountToken?: string;
}

/** Calls the web app's API routes. The config is read again for each request. */
export function createClient(getConfig: () => ClientConfig) {
  async function call<T>(
    method: "GET" | "POST" | "DELETE",
    path: string,
    body?: FormData | object,
    signal?: AbortSignal,
  ): Promise<T> {
    const { serverUrl = "", groqKey, geminiKey, accountToken } = getConfig();
    const headers = new Headers();
    if (groqKey) headers.set("x-groq-key", groqKey);
    if (geminiKey) headers.set("x-gemini-key", geminiKey);
    if (accountToken) headers.set("authorization", `Bearer ${accountToken}`);
    const response = await fetch(`${serverUrl}/api/${path}`, {
      method,
      headers,
      body: body instanceof FormData ? body : JSON.stringify(body),
      signal,
    });
    if (!response.ok) throw new ApiError(response.status);
    return response.json() as Promise<T>;
  }
  const post = <T>(path: string, body: FormData | object, signal?: AbortSignal) =>
    call<T>("POST", path, body, signal);

  return {
    call,
    /** Adds a session to the user's account, or replaces an older version of it. */
    uploadSession: (session: Session & { updatedAt: number }) =>
      post<object>("user/sessions", session),
    /** Exchanges the code shown by the web app for a token. */
    linkAccount: (code: string) => post<{ token: string; email: string }>("user/link", { code }),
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
