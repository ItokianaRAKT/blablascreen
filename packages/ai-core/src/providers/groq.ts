import type { KeyRotator } from "./key-rotator";
import { MODELS } from "./models";

const API = "https://api.groq.com/openai/v1";

export async function askGroq(
  keys: KeyRotator,
  model: string,
  system: string,
  user: string,
  schema: object,
): Promise<string> {
  const response = await keys.fetch(model, `${API}/chat/completions`, (key) => ({
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      reasoning_effort: "low",
      response_format: {
        type: "json_schema",
        json_schema: { name: "answer", strict: true, schema },
      },
    }),
  }));
  const data = (await response.json()) as { choices?: { message?: { content?: string | null } }[] };
  return data.choices?.[0]?.message?.content ?? "";
}

export async function transcribeWithGroq(
  keys: KeyRotator,
  audio: File,
  language: string,
  prompt?: string,
): Promise<string> {
  const form = new FormData();
  form.set("file", audio);
  form.set("model", MODELS.groqTranscription);
  form.set("language", language);
  form.set("temperature", "0");
  if (prompt) form.set("prompt", prompt);

  const response = await keys.fetch(
    MODELS.groqTranscription,
    `${API}/audio/transcriptions`,
    (key) => ({ method: "POST", headers: { authorization: `Bearer ${key}` }, body: form }),
  );
  return ((await response.json()) as { text?: string }).text ?? "";
}
