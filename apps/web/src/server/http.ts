import type { Language } from "@blablascreen/ai-core";

const MAX_BODY_BYTES = 12_000_000;

// A failed fetch is a TypeError too, but with a cause.
export const isBadInput = (error: unknown): error is Error =>
  (error instanceof TypeError || error instanceof RangeError) && !error.cause;

export const failure = (status: number, error: string) => Response.json({ error }, { status });

export function tooMany(waitSeconds: number): Response {
  const response = failure(429, "Too many requests");
  response.headers.set("retry-after", String(waitSeconds));
  return response;
}

/** Headers that let a browser extension read the answer. Web pages cannot forge this origin. */
function corsHeaders({ headers }: Request): Record<string, string> | undefined {
  const origin = headers.get("origin");
  if (!origin?.startsWith("chrome-extension://")) return undefined;
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, DELETE",
    "access-control-allow-headers": "authorization, content-type, x-groq-key, x-gemini-key",
    "access-control-max-age": "86400",
    vary: "Origin",
  };
}

/** Answers the question a browser asks before an extension's request. */
export function preflight(request: Request): Response {
  const headers = corsHeaders(request);
  return new Response(null, { status: headers ? 204 : 403, headers });
}

/** Refuses what no route accepts, and lets extensions read the answer of the others. */
export async function respond(request: Request, run: () => Promise<Response>): Promise<Response> {
  const cors = corsHeaders(request);
  // Other sites must not act through a visitor's browser.
  if (!cors && request.headers.get("sec-fetch-site") === "cross-site") {
    return failure(403, "Cross-site requests are not allowed");
  }
  const isTooLarge = Number(request.headers.get("content-length")) > MAX_BODY_BYTES;
  const response = isTooLarge ? failure(413, "Request is too large") : await run();
  for (const [name, value] of Object.entries(cors ?? {})) response.headers.set(name, value);
  return response;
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

export function readNumber(value: unknown, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`Expected "${name}" to be a number`);
  }
  return value;
}

/** Reads each item of a list. */
export function readList<T>(value: unknown, name: string, read: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new TypeError(`Expected "${name}" to be a list`);
  return value.map(read);
}
