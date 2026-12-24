import { createAiKeys, NoKeyAvailableError, type AiKeys } from "@blablascreen/ai-core";
import { readUserId } from "./auth";
import { failure, isBadInput, respond, tooMany } from "./http";
import { limit, readIp, type Limited } from "./rate-limit";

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

/** Seconds to wait before another request, if this user or address already made too many. */
async function readWait(request: Request, what: Limited): Promise<number | undefined> {
  // A database that is down must not stop the captions.
  const userId = await readUserId(request).catch(() => undefined);
  const hasOwnKey = request.headers.has("x-groq-key") || request.headers.has("x-gemini-key");
  // Counted by address even with a key, because anyone can make up keys.
  const who = userId ? `user:${userId}` : `ip:${readIp(request)}`;
  return limit(what, who, Boolean(userId) || hasOwnKey);
}

/** Runs an AI task with the right keys, and turns its errors into HTTP answers. */
export function answer(
  request: Request,
  what: Limited,
  task: (keys: AiKeys) => Promise<object>,
): Promise<Response> {
  return respond(request, () => run(request, what, task));
}

async function run(
  request: Request,
  what: Limited,
  task: (keys: AiKeys) => Promise<object>,
): Promise<Response> {
  const wait = await readWait(request, what);
  if (wait) return tooMany(wait);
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
