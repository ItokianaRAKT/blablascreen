"use client";

import { updateSettings, useSettings } from "../lib/settings";

/** Switches captions, suggested sentences and voice together. */
export function LanguageToggle() {
  const { language } = useSettings();
  const isFrench = language === "fr";
  return (
    <button
      type="button"
      aria-label={
        isFrench ? "Langue : français. Passer au malgache" : "Langue : malgache. Passer au français"
      }
      onClick={() => updateSettings({ language: isFrench ? "mg" : "fr" })}
      className="relative grid h-11 w-25 shrink-0 cursor-pointer grid-cols-2 items-center rounded-full border-2 border-ink bg-surface p-0.5 font-bold shadow-neo transition-[translate,box-shadow] duration-75 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
    >
      <span
        className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full border-2 border-charcoal bg-marker transition-transform duration-150 motion-reduce:transition-none ${isFrench ? "" : "translate-x-full"}`}
      />
      <span className={`relative ${isFrench ? "text-charcoal" : "text-ink/65"}`}>FR</span>
      <span className={`relative ${isFrench ? "text-ink/65" : "text-charcoal"}`}>MG</span>
    </button>
  );
}
