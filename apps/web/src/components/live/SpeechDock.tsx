"use client";

import { useEffect, useRef, useState } from "react";
import { suggestPhrases } from "../../lib/api";
import { explain } from "@blablascreen/ai-core";
import { topPhrases } from "../../lib/phrases";
import { listPhrases, type CustomPhrase } from "../../lib/storage";
import { typeset } from "../../lib/typography";
import { Icon } from "../Icon";
import { ClearButton, NeoButton } from "../neo";
import { useLive } from "./LiveProvider";
import { PhraseSheet } from "./PhraseSheet";

const DEBOUNCE_MS = 900;
const MIN_KEYWORDS_LENGTH = 3;
const CONTEXT_LENGTH = 400;

const SPEAK_LABELS = { idle: "PARLER", loading: "ANNULER", speaking: "ARRÊTER" };

export function SpeechDock() {
  const { language, transcript, speech, say } = useLive();
  const [text, setText] = useState("");
  // What the suggestions are made from. Editing a picked sentence does not change it.
  const [keywords, setKeywords] = useState("");
  const [isPicked, setIsPicked] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [custom, setCustom] = useState<CustomPhrase[]>([]);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const sheetButton = useRef<HTMLButtonElement>(null);

  const [shownLanguage, setShownLanguage] = useState(language);
  if (shownLanguage !== language) {
    // A sentence in the other language would be read with the wrong voice.
    setShownLanguage(language);
    setSuggestions([]);
    if (isPicked) setText(keywords);
    setIsPicked(false);
  }

  useEffect(() => {
    listPhrases().then(setCustom, () => setStatus("Impossible de lire vos phrases."));
  }, []);

  // A ref, because new captions must not trigger new requests.
  const context = useRef("");
  useEffect(() => {
    context.current = transcript.slice(-CONTEXT_LENGTH);
  }, [transcript]);

  const query = keywords.trim();
  useEffect(() => {
    if (query.length < MIN_KEYWORDS_LENGTH) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus("Recherche de phrases…");
      try {
        setSuggestions(await suggestPhrases(query, language, context.current, controller.signal));
        setStatus("");
      } catch (failure) {
        if (!controller.signal.aborted) setStatus(explain(failure));
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
      setStatus("");
    };
  }, [query, language]);

  function type(value: string) {
    setText(value);
    if (!value.trim()) {
      setIsPicked(false);
      setKeywords("");
      setSuggestions([]);
    } else if (!isPicked) setKeywords(value);
  }

  function pick(sentence: string) {
    setText(sentence);
    setIsPicked(true);
  }

  async function submit() {
    if (speech.state !== "idle") return speech.stop();
    const said = text;
    // Gives the room back to the captions, and drops an answer that is no longer needed.
    setSuggestions([]);
    setKeywords("");
    setIsPicked(true);
    if (!(await say(said.trim()))) return;
    // Ready for the next reply, unless the user already started it.
    setText((current) => {
      if (current !== said) return current;
      setIsPicked(false);
      return "";
    });
  }

  if (isSheetOpen) {
    return (
      <PhraseSheet
        custom={custom}
        onChange={setCustom}
        onClose={() => {
          setIsSheetOpen(false);
          requestAnimationFrame(() => sheetButton.current?.focus());
        }}
      />
    );
  }

  const isEmpty = !text.trim();
  const favoritesShown = isEmpty
    ? topPhrases(
        custom.filter((phrase) => phrase.language === language).map((phrase) => phrase.text),
        language,
      )
    : [];
  const pills = isEmpty ? favoritesShown : suggestions;
  const isLoadingVoice = speech.state === "loading" && language === "mg";
  const message = speech.error || (isLoadingVoice ? "Chargement de la voix malgache…" : status);

  return (
    <section
      aria-label="Parler"
      className="-mx-4 shrink-0 space-y-3 border-t-2 border-ink bg-paper px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      {pills.length > 0 && (
        <ul
          aria-label={isEmpty ? "Phrases favorites" : "Phrases proposées"}
          className="max-h-[28dvh] space-y-2 overflow-y-auto short:max-h-[20dvh]"
        >
          {pills.map((sentence) => (
            <li key={sentence}>
              <button
                type="button"
                aria-pressed={sentence === text}
                onClick={() => pick(sentence)}
                className="min-h-9 max-w-full rounded-[1.125rem] border-[1.5px] border-ink bg-surface px-3 py-1 text-left font-sans text-[0.8125rem] leading-snug font-medium text-pretty active:translate-y-px aria-pressed:bg-blush"
              >
                {typeset(`« ${sentence} »`)}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="text-sm font-semibold empty:hidden">
        {message}
      </p>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="flex items-end gap-2.5">
          <div className="relative min-w-0 flex-1">
            <textarea
              ref={input}
              aria-label="Mots-clés ou phrase à dire"
              placeholder={
                language === "fr" ? "Mots-clés : merci signer où" : "Teny : misaotra aiza"
              }
              rows={1}
              maxLength={500}
              value={text}
              onChange={(event) => type(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) {
                  return;
                }
                event.preventDefault();
                if (!isEmpty) void submit();
              }}
              className="block field-sizing-content max-h-28 min-h-12 w-full resize-none rounded-xl border-2 border-ink bg-surface py-2.5 pr-11 pl-3 shadow-neo-sm placeholder:text-muted"
            />
            {text && (
              <ClearButton
                className="absolute! right-3 bottom-3.5"
                onClick={() => {
                  type("");
                  input.current?.focus();
                }}
              />
            )}
          </div>
          <NeoButton
            ref={sheetButton}
            aria-label="Phrases rapides"
            title="Phrases rapides"
            onClick={() => setIsSheetOpen(true)}
            className="size-12 p-0!"
          >
            <Icon name="bolt" className="size-6" />
          </NeoButton>
        </div>
        <NeoButton
          type="submit"
          tone="crimson"
          disabled={speech.state === "idle" && isEmpty}
          className="min-h-12 w-full"
        >
          <Icon name={speech.state === "idle" ? "volume" : "stop"} />
          {SPEAK_LABELS[speech.state]}
        </NeoButton>
      </form>
    </section>
  );
}
