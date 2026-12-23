import { createClient } from "@blablascreen/ai-core";
import { getSettings } from "./settings";

export const { transcribeAudio, summarize, suggestPhrases } = createClient(getSettings);
