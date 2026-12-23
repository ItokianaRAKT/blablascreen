import {
  createAiKeys,
  NoKeyAvailableError,
  type AiKeys,
  type Language,
} from "@blablascreen/ai-core";

const MAX_BODY_BYTES = 12_000_000;

// One per process: it remembers which keys are rate limited.
const serverKeys = createAiKeys(process.env);

/** The user's own keys, sent as headers, replace the server's. */
function keysFor({ headers }: Request): AiKeys {
  const groq = headers.get("x-groq-key")?.trim();
  const gemini = headers.get("x-gemini-key")?.trim();
  const own = createAiKeys({ GROQ_API_KEYS: groq, GEMINI_API_KEYS: gemini });
  return {
    groq: groq ? own.groq : serverKeys.groq,
    gemini: gemini ? own.gemini : serverKeys.gemini,
  };
}

const isNoKey = (error: unknown): boolean =>
  error instanceof NoKeyAvailableError ||
  (error instanceof AggregateError && error.errors.every(isNoKey));

// A failed fetch is a TypeError too, but with a cause.
const isBadInput = (error: unknown): error is Error =>
  (error instanceof TypeError || error instanceof RangeError) && !error.cause;

const failure = (status: number, error: string) => Response.json({ error }, { status });

/** Headers that let a browser extension read the answer. Web pages cannot forge this origin. */
function corsHeaders({ headers }: Request): Record<string, string> | undefined {
  const origin = headers.get("origin");
  if (!origin?.startsWith("chrome-extension://")) return undefined;
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "POST",
    "access-control-allow-headers": "content-type, x-groq-key, x-gemini-key",
    "access-control-max-age": "86400",
    vary: "Origin",
  };
}

/** Answers the question a browser asks before an extension's request. */
export function preflight(request: Request): Response {
  const headers = corsHeaders(request);
  return new Response(null, { status: headers ? 204 : 403, headers });
}

/** Runs an AI task with the right keys, and turns its errors into HTTP answers. */
export async function answer(
  request: Request,
  task: (keys: AiKeys) => Promise<object>,
): Promise<Response> {
  const response = await run(request, task);
  for (const [name, value] of Object.entries(corsHeaders(request) ?? {})) {
    response.headers.set(name, value);
  }
  return response;
}

async function run(request: Request, task: (keys: AiKeys) => Promise<object>): Promise<Response> {
  // Other sites must not spend the free quota through a visitor's browser.
  if (!corsHeaders(request) && request.headers.get("sec-fetch-site") === "cross-site") {
    return failure(403, "Cross-site requests are not allowed");
  }
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
    return failure(413, "Request is too large");
  }
  try {
    return Response.json(await task(keysFor(request)));
  } catch (error) {
    if (isBadInput(error)) return failure(400, error.message);
    if (isNoKey(error)) return failure(503, "No API key is available");
    // Cut short, because a provider may quote the conversation in its error.
    const causes: unknown[] = error instanceof AggregateError ? error.errors : [error];
    console.error("AI task failed:", ...causes.map((cause) => String(cause).slice(0, 120)));
    return failure(502, "The AI provider failed");
  }
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null) throw new TypeError("Expected a JSON object");
  return body as Record<string, unknown>;
}

export function readText(value: unknown, name: string): string {
  if (typeof value !== "string") throw new TypeError(`Expected "${name}" to be text`);
  return value;
}

export function readLanguage(value: unknown): Language {
  if (value !== "fr" && value !== "mg") throw new TypeError('Expected "language" to be fr or mg');
  return value;
}
