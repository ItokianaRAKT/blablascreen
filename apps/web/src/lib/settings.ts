import type { Language } from "@blablascreen/ai-core";
import { useSyncExternalStore } from "react";
import { SETTINGS_KEY } from "./theme-script";

export interface Settings {
  language: Language;
  captionSize: "M" | "L" | "XL";
  theme: "light" | "dark";
  speechRate: number;
  groqKey: string;
  geminiKey: string;
  /** Texts of the quick phrases marked with a star, the latest first. */
  favorites: string[];
}

const DEFAULTS: Settings = {
  language: "fr",
  captionSize: "M",
  theme: "light",
  speechRate: 1,
  groqKey: "",
  geminiKey: "",
  favorites: [],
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
  document.documentElement.dataset.theme = settings.theme;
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
