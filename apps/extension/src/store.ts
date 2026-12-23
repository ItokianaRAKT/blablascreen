import { useSyncExternalStore } from "react";
import {
  DEFAULT_SETTINGS,
  send,
  sessionKey,
  type Capture,
  type Settings,
  type StoredSession,
} from "./state";

/** A copy of chrome.storage, where the other parts of the extension write. */
let stored: Record<string, unknown> | undefined;
const listeners = new Set<() => void>();

function change(next: Record<string, unknown>) {
  stored = next;
  for (const listener of listeners) listener();
}

chrome.storage.onChanged.addListener((changes) => {
  if (!stored) return;
  const next = { ...stored };
  for (const [key, { newValue }] of Object.entries(changes)) next[key] = newValue;
  change(next);
});
void Promise.all([chrome.storage.local.get(null), chrome.storage.session.get(null)]).then(
  ([local, session]) => change({ ...local, ...session }),
);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Undefined until the storage is read. */
export function useStore() {
  const all = useSyncExternalStore(subscribe, () => stored);
  if (!all) return undefined;
  const sessions = Object.entries(all)
    .filter(([key, value]) => key.startsWith("session:") && value)
    .map(([, value]) => value as StoredSession)
    .sort((a, b) => b.createdAt - a.createdAt);
  return {
    settings: { ...DEFAULT_SETTINGS, ...(all.settings as Partial<Settings> | undefined) },
    capture: (all.capture ?? null) as Capture | null,
    notice: (all.notice ?? "") as string,
    /** The page refused the subtitles, so only the panel shows them. */
    isOverlayBlocked: all.isOverlayBlocked === true,
    /** The ids of the bubbles the user pinned. */
    pins: (all.pins ?? []) as string[],
    /** The newest first. */
    sessions,
  };
}

export async function updateSettings(change: Partial<Settings>) {
  const { settings } = await chrome.storage.local.get<{ settings?: Partial<Settings> }>("settings");
  const next = { ...DEFAULT_SETTINGS, ...settings, ...change };
  await chrome.storage.local.set({ settings: next });
  await send({ to: "offscreen", type: "settings", settings: next });
}

export const togglePin = (pins: string[], id: string) =>
  chrome.storage.local.set({
    pins: pins.includes(id) ? pins.filter((pin) => pin !== id) : [...pins, id],
  });

export const deleteSession = (id: string) => chrome.storage.local.remove(sessionKey(id));
