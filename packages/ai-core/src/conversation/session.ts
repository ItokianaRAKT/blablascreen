import type { Language } from "../types";

export interface Message {
  speaker: "me" | "other";
  text: string;
  /** Milliseconds since 1970. Unknown in sessions saved by the first version. */
  at?: number;
}

export interface Session {
  id: string;
  /** When the conversation began, in milliseconds since 1970. */
  createdAt: number;
  /** Unknown in sessions saved by the first version. */
  durationSeconds?: number;
  languages: Language[];
  title: string;
  messages: Message[];
  bullets: string[];
  keywords: string[];
}
