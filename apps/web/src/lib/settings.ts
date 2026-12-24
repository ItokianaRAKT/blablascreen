import type { Language } from "@blablascreen/ai-core";
import { useSyncExternalStore } from "react";
import { SETTINGS_KEY } from "./text-size-script";

export interface Settings {
  language: Language;
  /** Scales the whole app. */
  textSize: "M" | "L" | "XL";
  speechRate: number;
  groqKey: string;
  geminiKey: string;
  /** Chose to use the app without an account, so the welcome screen stays away. */
  isGuest: boolean;
}

const DEFAULTS: Settings = {
  language: "fr",
  textSize: "M",
  speechRate: 1,
  groqKey: "",
  geminiKey: "",
  isGuest: false,
};

let settings: Settings | undefined;
const listeners = new Set<() => void>();

export function getSettings(): Settings {
  if (!settings) {
    try {
      settings = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") };
    } catch {
      // Storage is blocked or corrupt.
      settings = DEFAULTS;
    }
  }
  return settings!;
}

export function updateSettings(change: Partial<Settings>) {
  settings = { ...getSettings(), ...change };
  document.documentElement.dataset.textSize = settings.textSize;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage is blocked: the settings last until the page closes.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useSettings = () => useSyncExternalStore(subscribe, getSettings, () => DEFAULTS);
