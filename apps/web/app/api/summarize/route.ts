import { summarizeLive } from "@blablascreen/ai-core";
import { answer } from "../../../src/server/ai";
import { readJson, readLanguage, readText } from "../../../src/server/http";

export { preflight as OPTIONS } from "../../../src/server/http";

/** JSON: `transcript`, `durationSeconds` (how long it took to say) and `language`. */
export function POST(request: Request) {
  return answer(request, "summarize", async (keys) => {
    const { transcript, durationSeconds, language } = await readJson(request);
    if (typeof durationSeconds !== "number" || !(durationSeconds > 0)) {
      throw new RangeError('Expected "durationSeconds" to be a positive number');
    }
    return summarizeLive(keys, {
      transcript: readText(transcript, "transcript"),
      durationSeconds,
      language: readLanguage(language),
    });
  });
}
