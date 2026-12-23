"use client";

import { useEffect, useState } from "react";
import { CATEGORIES, PHRASES, type Category } from "../lib/phrases";
import { updateSettings, useSettings } from "../lib/settings";
import { useSpeech } from "../lib/speech";
import { deletePhrase, listPhrases, savePhrase, type CustomPhrase } from "../lib/storage";
import { LanguageToggle } from "./LanguageToggle";
import { NeoButton, NeoCard } from "./neo";

const FIELD = "min-h-12 w-full rounded-xl border-2 border-ink bg-surface px-3 text-lg";

export function PhraseBoard() {
  const { language } = useSettings();
  const { state, error, speak, stop } = useSpeech();
  const [spoken, setSpoken] = useState("");
  const [custom, setCustom] = useState<CustomPhrase[]>([]);
  const [storageError, setStorageError] = useState("");
  const [text, setText] = useState("");
  const [category, setCategory] = useState<Category>("Quotidien");

  useEffect(() => {
    listPhrases().then(setCustom, () => setStorageError("Impossible de lire vos phrases."));
  }, []);

  function say(phrase: string) {
    if (state !== "idle" && spoken === phrase) return stop();
    setSpoken(phrase);
    void speak(phrase, language);
  }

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
      setCustom((list) => [phrase, ...list]);
      setText("");
      setStorageError("");
    } catch {
      setStorageError("La phrase n'a pas pu être enregistrée.");
    }
  }

  async function remove({ id, text: phrase }: CustomPhrase) {
    if (!confirm(`Supprimer « ${phrase} » ?`)) return;
    try {
      await deletePhrase(id);
      setCustom((list) => list.filter((other) => other.id !== id));
    } catch {
      setStorageError("La phrase n'a pas pu être supprimée.");
    }
  }

  const message =
    storageError || error || (state === "loading" ? "Chargement de la voix malgache…" : "");

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p>Touchez une phrase pour la dire.</p>
        <LanguageToggle
          value={language}
          onChange={(next) => {
            stop();
            updateSettings({ language: next });
          }}
        />
      </div>
      <p
        role="status"
        className="sticky top-2 z-10 rounded-xl border-2 border-ink bg-surface px-3 py-2 font-semibold empty:hidden"
      >
        {message}
      </p>
      {CATEGORIES.map((name) => {
        const own = custom.filter(
          (phrase) => phrase.category === name && phrase.language === language,
        );
        const phrases = [
          ...own.map((phrase) => ({ text: phrase.text, own: phrase })),
          ...PHRASES[name].map((phrase) => ({ text: phrase[language], own: undefined })),
        ];
        return (
          <section key={name} aria-label={name} className="space-y-3">
            <h2 className="text-xl font-bold">{name}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {phrases.map((phrase) => {
                const isActive = state !== "idle" && spoken === phrase.text;
                const tone = name === "Urgence" ? "crimson" : "surface";
                return (
                  <li key={phrase.own?.id ?? phrase.text} className="flex gap-2">
                    <NeoButton
                      tone={isActive ? "marker" : tone}
                      aria-pressed={isActive}
                      onClick={() => say(phrase.text)}
                      className="min-h-16 flex-1 rounded-2xl! text-left font-sans text-lg leading-snug wrap-anywhere"
                    >
                      {phrase.text}
                    </NeoButton>
                    {phrase.own && (
                      <NeoButton
                        aria-label={`Supprimer « ${phrase.text} »`}
                        onClick={() => remove(phrase.own)}
                      >
                        ×
                      </NeoButton>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <NeoCard>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void add();
          }}
        >
          <h2 className="text-xl font-bold">Ajouter une phrase</h2>
          <label className="block space-y-1 font-bold">
            <span>Phrase en {language === "fr" ? "français" : "malgache"}</span>
            <input
              required
              maxLength={300}
              value={text}
              onChange={(event) => setText(event.target.value)}
              className={`${FIELD} font-sans font-normal`}
            />
          </label>
          <label className="block space-y-1 font-bold">
            <span>Catégorie</span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value as Category)}
              className={FIELD}
            >
              {CATEGORIES.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <NeoButton type="submit" tone="crimson">
            Ajouter
          </NeoButton>
        </form>
      </NeoCard>
    </>
  );
}
