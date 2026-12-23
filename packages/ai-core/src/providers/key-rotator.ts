const TIMEOUT_MS = 30_000;
// shortcut: Gemini puts its delay in the body, not in retry-after, so it waits this default;
// parse RetryInfo if the extra 429s matter.
const DEFAULT_COOLDOWN_MS = 60_000;

/** The provider answered with an error that another key would not fix. */
export class ProviderError extends Error {
  override name = "ProviderError";
}

/** No key can serve the request now: none is configured, or all are rate limited or rejected. */
export class NoKeyAvailableError extends Error {
  override name = "NoKeyAvailableError";
}

/** Spreads requests over several free API keys and skips those that hit a limit. */
export class KeyRotator {
  readonly #keys: string[];
  readonly #blockedUntil = new Map<string, number>();
  #next = 0;

  /** @param keys Comma-separated API keys, as found in the environment. */
  constructor(
    readonly provider: string,
    keys: string | undefined,
  ) {
    const list = (keys ?? "").split(",").map((key) => key.trim());
    this.#keys = [...new Set(list.filter(Boolean))];
  }

  /**
   * Sends a request with the next key, then with each other key while the answer is a rate limit
   * or a rejected key. Providers count limits per model, so a key is blocked for `model` only.
   */
  async fetch(model: string, url: string, init: (key: string) => RequestInit): Promise<Response> {
    const start = this.#next++;
    let lastStatus: number | undefined;

    for (let i = 0; i < this.#keys.length; i++) {
      const key = this.#keys[(start + i) % this.#keys.length]!;
      const slot = `${model} ${key}`;
      if ((this.#blockedUntil.get(slot) ?? 0) > Date.now()) continue;

      const response = await fetch(url, {
        ...init(key),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) return response;

      const body = await response.text();
      if (!isKeyFailure(response.status, body)) {
        throw new ProviderError(
          `${this.provider} answered ${response.status}: ${body.slice(0, 300)}`,
        );
      }
      lastStatus = response.status;
      const seconds = Number(response.headers.get("retry-after"));
      this.#blockedUntil.set(
        slot,
        Date.now() + (seconds > 0 ? seconds * 1000 : DEFAULT_COOLDOWN_MS),
      );
    }

    throw new NoKeyAvailableError(
      this.#keys.length === 0
        ? `No API key configured for ${this.provider}`
        : `All ${this.provider} keys are unavailable for ${model}` +
            (lastStatus ? ` (last status ${lastStatus})` : ""),
    );
  }
}

function isKeyFailure(status: number, body: string): boolean {
  // Gemini reports an invalid key as a 400.
  return [401, 403, 429].includes(status) || (status === 400 && body.includes("API_KEY_INVALID"));
}

export interface AiKeys {
  groq: KeyRotator;
  gemini: KeyRotator;
}

/** Server-side only. Create it once per process, since it remembers which keys are blocked. */
export function createAiKeys(env: { [name: string]: string | undefined }): AiKeys {
  return {
    groq: new KeyRotator("Groq", env.GROQ_API_KEYS),
    gemini: new KeyRotator("Gemini", env.GEMINI_API_KEYS),
  };
}
