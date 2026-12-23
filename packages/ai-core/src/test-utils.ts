import { vi } from "vitest";

/** Answers each fetch with the next response, and records the calls. */
export function mockFetch(...responses: Response[]) {
  const mock = vi.fn<typeof fetch>(async () => {
    const response = responses.shift();
    if (!response) throw new Error("Unexpected fetch");
    return response;
  });
  vi.stubGlobal("fetch", mock);
  return {
    mock,
    url: (call: number) => String(mock.mock.calls[call]![0]),
    init: (call: number) => mock.mock.calls[call]![1]!,
    json: (call: number) => JSON.parse(String(mock.mock.calls[call]![1]!.body)),
  };
}

export const groqSays = (content: string) => Response.json({ choices: [{ message: { content } }] });

export const geminiSays = (text: string) =>
  Response.json({ candidates: [{ content: { parts: [{ text }] } }] });

export const failure = (status: number, body = "", headers?: HeadersInit) =>
  new Response(body, { status, headers });

export const ENV = { GROQ_API_KEYS: "groq-a, groq-b", GEMINI_API_KEYS: "gem-a,gem-b" };
