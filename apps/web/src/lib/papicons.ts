/** Papicons used by the app (https://github.com/PapillonApp/Papicons, MIT license). */
export const PAPICONS = [
  "archive",
  "bolt",
  "check",
  "chevron-down",
  "cross",
  "download",
  "gears",
  "pause",
  "plus",
  "search",
  "sparkles",
  "star",
  "stop",
  "text-bubble-2",
  "trash",
  "volume",
] as const;

// Papicons has no microphone, so this one is ours, in the same style.
export type PapiconName = (typeof PAPICONS)[number] | "microphone";
