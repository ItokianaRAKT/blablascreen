import type { Language, LiveSummary, Segment } from "@blablascreen/ai-core";

export interface Settings {
  language: Language;
  mode: "reunion" | "video";
  /** Where the web app runs, without a final slash. */
  serverUrl: string;
  groqKey: string;
  geminiKey: string;
  /** Signs in to the web app's account. Empty for guests. */
  accountToken: string;
  accountEmail: string;
  captionSize: "M" | "L" | "XL";
  captionBackground: "black" | "paper" | "clear";
  captionPosition: "bottom" | "top";
}

export const DEFAULT_SETTINGS: Settings = {
  language: "fr",
  mode: "reunion",
  serverUrl: "http://localhost:3000",
  groqKey: "",
  geminiKey: "",
  accountToken: "",
  accountEmail: "",
  captionSize: "L",
  captionBackground: "black",
  captionPosition: "bottom",
};

/** The tab being captured. Kept in chrome.storage.session, so it does not outlive the browser. */
export interface Capture {
  tabId: number;
  title: string;
  sessionId: string;
}

/** Kept in chrome.storage.local under `session:<id>`. */
export interface StoredSession {
  id: string;
  /** When the capture began, in milliseconds since 1970, like the start of each segment. */
  createdAt: number;
  /** Set at each write. Unknown in older sessions. */
  updatedAt?: number;
  title: string;
  segments: Segment[];
  summary: LiveSummary | null;
}

export const sessionKey = (id: string) => `session:${id}`;

/** Every extension page hears every message, so each one names its reader. */
export type Message =
  | { to: "offscreen"; type: "start"; streamId: string; capture: Capture; settings: Settings }
  | { to: "offscreen"; type: "settings"; settings: Settings }
  | { to: "offscreen"; type: "stop" }
  | { to: "background"; type: "capture"; capture: Capture | null }
  | { to: "background"; type: "session"; session: StoredSession }
  | { to: "background"; type: "notice"; notice: string };

/** Resolves to true once the message is handled, and to undefined when nobody reads it. */
export const send = (message: Message): Promise<boolean | undefined> =>
  chrome.runtime.sendMessage<Message, boolean | undefined>(message).catch(() => undefined);
