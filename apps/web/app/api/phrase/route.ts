import { buildPhrases } from "@blablascreen/ai-core";
import { answer } from "../../../src/server/ai";
import { readJson, readLanguage, readText } from "../../../src/server/http";

export { preflight as OPTIONS } from "../../../src/server/http";

/** JSON: `keywords`, `language` and an optional `context` (what was just said). */
export function POST(request: Request) {
  return answer(request, "phrase", async (keys) => {
    const { keywords, language, context } = await readJson(request);
    const candidates = await buildPhrases(keys, {
      keywords: readText(keywords, "keywords"),
      language: readLanguage(language),
      context: readText(context ?? "", "context"),
    });
    return { candidates };
  });
}
