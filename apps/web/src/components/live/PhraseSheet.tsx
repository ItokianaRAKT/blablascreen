"use client";

import { Icon, NeoButton, NeoChip, typeset } from "@blablascreen/ui";
import { useRef, useState } from "react";
import { CATEGORIES, PHRASES, type Category } from "../../lib/phrases";
import { deletePhrase, savePhrase, type CustomPhrase } from "../../lib/storage";
import { SignInPrompt } from "../SignInPrompt";
import { useLive } from "./LiveProvider";

const CLOSING_SWIPE_PX = 50;

export function PhraseSheet({
  custom,
  onChange,
  onClose,
}: {
  custom: CustomPhrase[];
  onChange: (phrases: CustomPhrase[]) => void;
  onClose: () => void;
}) {
  const { language, speech, say, canSave } = useLive();
  const [category, setCategory] = useState<Category>("Quotidien");
  const [isAdding, setIsAdding] = useState(false);
  const [text, setText] = useState("");
  const [spoken, setSpoken] = useState("");
  const [error, setError] = useState("");
  const touchY = useRef(0);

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
      .filter((phrase) => canSave && phrase.category === category && phrase.language === language)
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
      data-sheet
      data-no-swipe
      onKeyDown={({ key }) => key === "Escape" && onClose()}
      className="-mx-4 flex h-[56dvh] shrink-0 flex-col gap-3.5 rounded-t-3xl border-t-2 border-ink bg-paper px-4 pt-2 motion-safe:animate-sheet"
    >
      <div
        className="touch-none"
        onTouchStart={({ touches }) => void (touchY.current = touches[0]!.clientY)}
        onTouchEnd={({ changedTouches }) => {
          if (changedTouches[0]!.clientY - touchY.current > CLOSING_SWIPE_PX) onClose();
        }}
      >
        <span className="mx-auto mb-2.5 block h-1 w-11 rounded-full bg-ink/25" />
        <div className="flex items-center gap-2">
          <Icon name="bolt" className="size-6" />
          <h2 className="mr-auto text-xl font-semibold">
            Phrases rapides ({language.toUpperCase()})
          </h2>
          <NeoButton
            autoFocus
            aria-label="Fermer"
            onClick={onClose}
            className="size-10 min-h-0! p-0!"
          >
            <Icon name="cross" />
          </NeoButton>
        </div>
      </div>
      <div
        role="group"
        aria-label="Catégories"
        className="-mx-4 flex shrink-0 gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]"
      >
        {CATEGORIES.map((name) => (
          <NeoChip key={name} isActive={name === category} onClick={() => setCategory(name)}>
            {name}
          </NeoChip>
        ))}
      </div>
      <p role="status" className="text-sm font-semibold empty:hidden">
        {message}
      </p>
      <div className="-mx-4 min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <ul className="space-y-3">
          {phrases.map(({ text: phrase, own }) => {
            const isActive = speech.state !== "idle" && spoken === phrase;
            return (
              <li key={own?.id ?? phrase} className="flex gap-2">
                <NeoButton
                  tone={isActive ? "marker" : "surface"}
                  aria-pressed={isActive}
                  onClick={() => {
                    if (isActive) return speech.stop();
                    setSpoken(phrase);
                    void say(phrase);
                  }}
                  className="min-w-0 flex-1 justify-between! py-3 text-left font-sans text-[0.9375rem] leading-snug font-normal! wrap-anywhere"
                >
                  <span className="min-w-0">{typeset(phrase)}</span>
                  <Icon
                    name={isActive ? "stop" : "volume"}
                    className={`size-5 ${isActive ? "" : "text-crimson"}`}
                  />
                </NeoButton>
                {own && (
                  <NeoButton aria-label={`Supprimer : ${phrase}`} onClick={() => remove(own)}>
                    <Icon name="trash" />
                  </NeoButton>
                )}
              </li>
            );
          })}
        </ul>
        {!canSave ? (
          canSave === false && (
            <SignInPrompt next="/">
              Connecte-toi pour ajouter et sauvegarder tes propres phrases fétiches
            </SignInPrompt>
          )
        ) : isAdding ? (
          <form
            className="flex gap-2"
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
              className="min-h-11 min-w-0 flex-1 rounded-xl border-2 border-ink bg-surface px-3 placeholder:text-muted"
            />
            <NeoButton type="submit" tone="crimson" aria-label="Enregistrer la phrase">
              <Icon name="check" />
            </NeoButton>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink text-[0.9375rem] font-semibold active:translate-y-px"
          >
            <Icon name="plus" />
            Ajouter une phrase favorite
          </button>
        )}
      </div>
    </section>
  );
}
