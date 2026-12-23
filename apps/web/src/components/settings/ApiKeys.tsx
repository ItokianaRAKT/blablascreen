"use client";

import { useState } from "react";
import { updateSettings, useSettings, type Settings } from "../../lib/settings";
import { Icon } from "../Icon";
import { NeoButton, NeoCard, NeoTitle } from "../neo";

const KEYS = [
  { name: "groqKey", label: "Clé Groq (Gratuit)", url: "https://console.groq.com/keys" },
  {
    name: "geminiKey",
    label: "Clé Google AI Studio (Gemini)",
    url: "https://aistudio.google.com/apikey",
  },
] as const;

export function ApiKeys() {
  const settings = useSettings();
  // Only what the user changed, so that saving never erases a key that was not loaded yet.
  const [draft, setDraft] = useState<Partial<Settings>>({});
  const [isSaved, setIsSaved] = useState(false);
  return (
    <NeoCard className="p-3.5">
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          updateSettings(draft);
          setDraft({});
          setIsSaved(true);
        }}
      >
        <NeoTitle icon="key">Clés API personnelles (optionnel)</NeoTitle>
        {KEYS.map(({ name, label, url }) => (
          <div key={name} className="text-[0.9375rem]">
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor={name}>{label}</label>
              <a href={url} target="_blank" rel="noreferrer" className="text-[0.8125rem] underline">
                Obtenir<span className="sr-only"> : {label}</span>
              </a>
            </div>
            <div className="flex min-h-11 items-center gap-2.5 rounded-xl border-2 border-ink px-3 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink">
              <Icon name="key" className="size-4.5" />
              <input
                id={name}
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder="Aucune clé"
                value={draft[name] ?? settings[name]}
                onChange={(event) => {
                  setDraft({ ...draft, [name]: event.target.value.trim() });
                  setIsSaved(false);
                }}
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
              />
            </div>
          </div>
        ))}
        <NeoButton type="submit" tone={isSaved ? "marker" : "surface"} className="w-full">
          <Icon name={isSaved ? "check" : "save"} />
          <span aria-live="polite">{isSaved ? "Clés sauvegardées" : "Sauvegarder les clés"}</span>
        </NeoButton>
      </form>
    </NeoCard>
  );
}
