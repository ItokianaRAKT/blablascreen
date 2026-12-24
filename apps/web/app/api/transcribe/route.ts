import { transcribe } from "@blablascreen/ai-core";
import { answer } from "../../../src/server/ai";
import { readLanguage, readText } from "../../../src/server/http";

export { preflight as OPTIONS } from "../../../src/server/http";

/** Form fields: `audio` (a complete file), `language` and an optional `context`. */
export function POST(request: Request) {
  return answer(request, "transcribe", async (keys) => {
    const form = await request.formData().catch(() => null);
    const audio = form?.get("audio");
    if (!form || !(audio instanceof File)) throw new TypeError('Expected an "audio" file');
    const text = await transcribe(keys, {
      audioBase64: Buffer.from(await audio.arrayBuffer()).toString("base64"),
      mimeType: audio.type,
      language: readLanguage(form.get("language")),
      context: readText(form.get("context") ?? "", "context"),
    });
    return { text };
  });
}
