import { createClient } from "@blablascreen/ai-core";
import { getSettings } from "./settings";

export const { call, transcribeAudio, summarize, suggestPhrases } = createClient(getSettings);
