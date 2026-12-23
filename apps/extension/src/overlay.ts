import { withoutRepeats } from "@blablascreen/ai-core";
import { typeset } from "@blablascreen/ui";
import {
  DEFAULT_SETTINGS,
  sessionKey,
  type Capture,
  type Settings,
  type StoredSession,
} from "./state";

export interface Caption {
  id: string;
  text: string;
}

/** What content.ts shows. It holds the styles, because content.ts cannot import anything. */
export interface OverlayMessage {
  /** Null takes the subtitles away. */
  caption: Caption | null;
  position: Settings["captionPosition"];
  style: Record<string, string>;
}

const INK = "#141413";
const BACKGROUNDS: Record<Settings["captionBackground"], Record<string, string>> = {
  black: { background: "rgb(20 20 19 / 0.88)", color: "#fff", borderColor: "#ffe600" },
  paper: { background: "#faf8f5", color: INK, borderColor: INK },
  clear: {
    background: "transparent",
    color: "#fff",
    borderColor: "transparent",
    textShadow: `0 0 3px ${INK}, 0 0 6px ${INK}, 1px 1px 2px ${INK}, -1px -1px 2px ${INK}`,
  },
};
/** They grow with the window, so that they stay readable from afar in full screen. */
const SIZES = { M: "max(18px, 1.5vw)", L: "max(23px, 2vw)", XL: "max(30px, 2.7vw)" };

export const captionStyle = ({ captionSize, captionBackground }: Settings) => ({
  textShadow: "none",
  ...BACKGROUNDS[captionBackground],
  fontSize: SIZES[captionSize],
});

export function lastCaption(session: StoredSession | undefined): Caption | null {
  const last = withoutRepeats(session?.segments ?? []).at(-1);
  return last ? { id: last.id, text: typeset(`« ${last.text} »`) } : null;
}

async function show(tabId: number, message: OverlayMessage) {
  try {
    await chrome.tabs.sendMessage(tabId, message);
  } catch {
    // Nobody answered: the page is new, or has been reloaded.
    if (!message.caption) return;
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
    await chrome.tabs.sendMessage(tabId, message);
  }
}

async function sync(previousTabId: number | undefined) {
  const [{ settings: stored }, { capture }] = await Promise.all([
    chrome.storage.local.get<{ settings?: Partial<Settings> }>("settings"),
    chrome.storage.session.get<{ capture?: Capture | null }>("capture"),
  ]);
  const settings = { ...DEFAULT_SETTINGS, ...stored };
  const message = { position: settings.captionPosition, style: captionStyle(settings) };
  if (previousTabId !== undefined && previousTabId !== capture?.tabId) {
    await show(previousTabId, { ...message, caption: null });
  }
  if (!capture) return;
  const key = sessionKey(capture.sessionId);
  const session = (await chrome.storage.local.get<Record<string, StoredSession>>(key))[key];
  const caption = settings.mode === "video" ? lastCaption(session) : null;
  let isOverlayBlocked = false;
  try {
    await show(capture.tabId, { ...message, caption });
  } catch {
    isOverlayBlocked = true;
  }
  await chrome.storage.session.set({ isOverlayBlocked });
}

// One at a time, so that two texts never inject the script twice.
let queue = Promise.resolve();

/** Brings the subtitles on the page up to date with what was written in the storage. */
export function syncOverlay(changes: Record<string, chrome.storage.StorageChange>) {
  const isRelevant = (key: string) =>
    key === "capture" || key === "settings" || key.startsWith("session:");
  if (!Object.keys(changes).some(isRelevant)) return;
  const previous = changes.capture?.oldValue as Capture | null | undefined;
  queue = queue
    .then(() => sync(previous?.tabId))
    .catch((error: unknown) => console.error("Could not update the subtitles:", error));
}
