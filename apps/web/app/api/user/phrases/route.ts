import { readPhrase, savedRoutes } from "../../../../src/server/saved";
import { quickPhrases } from "../../../../src/server/schema";

export const { GET, POST, DELETE, OPTIONS } = savedRoutes(quickPhrases, readPhrase);
