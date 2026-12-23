import { ProviderError, type KeyRotator } from "./key-rotator";
import { MODELS } from "./models";

export type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } };

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
}

/** Returns the generated text, which is empty when the model had nothing to say. */
export async function askGemini(
  keys: KeyRotator,
  system: string,
  parts: GeminiPart[],
  schema?: object,
): Promise<string> {
  const response = await keys.fetch(
    MODELS.gemini,
    `https://generativelanguage.googleapis.com/v1beta/models/${MODELS.gemini}:generateContent`,
    (key) => ({
      method: "POST",
      headers: { "x-goog-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts }],
        generationConfig: schema && {
          responseFormat: { text: { mimeType: "APPLICATION_JSON", schema } },
        },
      }),
    }),
  );
  const { candidates } = (await response.json()) as GeminiResponse;
  if (!candidates?.[0]) throw new ProviderError("Gemini returned no candidate");
  return (candidates[0].content?.parts ?? [])
    .filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("");
}
