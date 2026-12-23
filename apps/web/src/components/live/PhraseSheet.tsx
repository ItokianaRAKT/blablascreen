"use client";

import { useState } from "react";
import { CATEGORIES, PHRASES, type Category } from "../../lib/phrases";
import { updateSettings, useSettings } from "../../lib/settings";
import { deletePhrase, savePhrase, type CustomPhrase } from "../../lib/storage";
import { NeoButton } from "../neo";
import { Papicon } from "../Papicon";
import { useLive } from "./LiveProvider";

const FIELD = "min-h-11 w-full rounded-xl border-2 border-ink bg-paper px-3";

export function PhraseSheet({
  custom,
  onChange,
  onClose,
}: {
  custom: CustomPhrase[];
  onChange: (phrases: CustomPhrase[]) => void;
  onClose: () => void;
}) {
  const { language, speech, say } = useLive();
  const { favorites } = useSettings();
  const [category, setCategory] = useState<Category>("Quotidien");
  const [isAdding, setIsAdding] = useState(false);
  const [text, setText] = useState("");
  const [spoken, setSpoken] = useState("");
  const [error, setError] = useState("");

  async function add() {
    const phrase = {
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      language,
      category,
      text: text.trim(),
    };
    if (!phrase.text) return;
    try {
      await savePhrase(phrase);
      onChange([phrase, ...custom]);
      setText("");
      setIsAdding(false);
      setError("");
    } catch {
      setError("La phrase n'a pas pu être enregistrée.");
    }
  }

  async function remove({ id, text: phrase }: CustomPhrase) {
    if (!confirm(`Supprimer « ${phrase} » ?`)) return;
    try {
      await deletePhrase(id);
      onChange(custom.filter((other) => other.id !== id));
    } catch {
      setError("La phrase n'a pas pu être supprimée.");
    }
  }

  const phrases: { text: string; own?: CustomPhrase }[] = [
    ...custom
      .filter((phrase) => phrase.category === category && phrase.language === language)
      .map((own) => ({ text: own.text, own })),
    ...PHRASES[category].map((phrase) => ({ text: phrase[language] })),
  ];
  const message =
    error ||
    speech.error ||
    (speech.state === "loading" && language === "mg" ? "Chargement de la voix malgache…" : "");

  return (
    <section
      aria-label="Phrases rapides"
      data-no-swipe
      onKeyDown={({ key }) => key === "Escape" && onClose()}
      className="-mx-4 flex h-[50dvh] shrink-0 flex-col gap-3 rounded-t-2xl border-2 border-b-0 border-ink bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] motion-safe:animate-sheet"
    >
      <div className="flex items-center gap-2">
        <h2 className="mr-auto text-lg font-bold">Phrases rapides</h2>
        <NeoButton
          aria-expanded={isAdding}
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center gap-1.5 px-3!"
        >
          <Papicon name="plus" className="size-5" />
          Ajouter
        </NeoButton>
        <NeoButton autoFocus aria-label="Fermer" onClick={onClose} className="flex px-2.5!">
          <Papicon name="cross" className="size-5" />
        </NeoButton>
      </div>
      <div role="group" aria-label="Catégories" className="grid grid-cols-2 gap-2 text-sm">
        {CATEGORIES.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={name === category}
            onClick={() => setCategory(name)}
            className="min-h-10 cursor-pointer rounded-lg border-2 border-ink px-2 font-bold aria-pressed:bg-ink aria-pressed:text-paper"
          >
            {name}
          </button>
        ))}
      </div>
      <p role="status" className="text-sm font-semibold empty:hidden">
        {message}
      </p>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 pb-1">
        {isAdding && (
          <form
            className="flex gap-2 pb-1"
            onSubmit={(event) => {
              event.preventDefault();
              void add();
            }}
          >
            <input
              autoFocus
              required
              maxLength={300}
              aria-label={`Nouvelle phrase en ${language === "fr" ? "français" : "malgache"}, catégorie ${category}`}
              placeholder={`Nouvelle phrase, ${category}`}
              value={text}
              onChange={(event) => setText(event.target.value)}
              className={FIELD}
            />
            <NeoButton type="submit" tone="crimson" aria-label="Enregistrer la phrase">
              <Papicon name="check" className="size-5" />
            </NeoButton>
          </form>
        )}
        <ul className="space-y-2">
          {phrases.map(({ text: phrase, own }) => {
            const isActive = speech.state !== "idle" && spoken === phrase;
            const isFavorite = favorites.includes(phrase);
            const others = favorites.filter((other) => other !== phrase);
            return (
              <li key={own?.id ?? phrase} className="flex gap-2">
                <NeoButton
                  tone={isActive ? "marker" : category === "Urgence" ? "crimson" : "surface"}
                  aria-pressed={isActive}
                  onClick={() => {
                    if (isActive) return speech.stop();
                    setSpoken(phrase);
                    void say(phrase);
                  }}
                  className="min-w-0 flex-1 text-left font-sans leading-snug wrap-anywhere"
                >
                  {phrase}
                </NeoButton>
                <NeoButton
                  tone={isFavorite ? "marker" : "surface"}
                  aria-label={`Favori : ${phrase}`}
                  aria-pressed={isFavorite}
                  onClick={() =>
                    updateSettings({ favorites: isFavorite ? others : [phrase, ...others] })
                  }
                  className="flex items-center px-2.5!"
                >
                  <Papicon name="star" className="size-5" />
                </NeoButton>
                {own && (
                  <NeoButton
                    aria-label={`Supprimer : ${phrase}`}
                    onClick={() => remove(own)}
                    className="flex items-center px-2.5!"
                  >
                    <Papicon name="trash" className="size-5" />
                  </NeoButton>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
