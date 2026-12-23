"use client";

import { useEffect, useRef, useState } from "react";
import { explain, suggestPhrases } from "../../lib/api";
import { topPhrases } from "../../lib/phrases";
import { useSettings } from "../../lib/settings";
import { listPhrases, type CustomPhrase } from "../../lib/storage";
import { NeoButton } from "../neo";
import { Papicon } from "../Papicon";
import { useLive } from "./LiveProvider";
import { PhraseSheet } from "./PhraseSheet";

const DEBOUNCE_MS = 900;
const MIN_KEYWORDS_LENGTH = 3;
const CONTEXT_LENGTH = 400;

const SPEAK_LABELS = { idle: "PARLER", loading: "ANNULER", speaking: "ARRÊTER" };

export function SpeechDock() {
  const { language, transcript, speech, say } = useLive();
  const { favorites } = useSettings();
  const [text, setText] = useState("");
  // What the suggestions are made from. Editing a picked sentence does not change it.
  const [keywords, setKeywords] = useState("");
  const [isPicked, setIsPicked] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [custom, setCustom] = useState<CustomPhrase[]>([]);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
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
        favorites,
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
      className="-mx-4 shrink-0 space-y-2 border-t-2 border-ink bg-paper px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      {pills.length > 0 && (
        <ul
          aria-label={isEmpty ? "Phrases favorites" : "Phrases proposées"}
          className="flex max-h-[28dvh] short:max-h-[20dvh] flex-wrap gap-2 overflow-y-auto pr-1 pb-1"
        >
          {pills.map((sentence) => (
            <li key={sentence} className={isEmpty ? "max-w-full" : "w-full"}>
              <NeoButton
                tone={sentence === text ? "marker" : "surface"}
                aria-pressed={sentence === text}
                onClick={() => pick(sentence)}
                className={`text-left font-sans leading-snug font-semibold! text-pretty ${isEmpty ? "max-w-full truncate px-3! text-sm" : "w-full"}`}
              >
                {sentence}
              </NeoButton>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="text-sm font-semibold empty:hidden">
        {message}
      </p>
      <form
        className="space-y-2.5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="flex items-end gap-2">
          <textarea
            aria-label="Mots-clés ou phrase à dire"
            placeholder={language === "fr" ? "bonjour carte étudiant…" : "salama karatra…"}
            rows={1}
            maxLength={500}
            value={text}
            onChange={(event) => type(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              if (!isEmpty) void submit();
            }}
            className="field-sizing-content max-h-28 min-h-13 min-w-0 flex-1 resize-none rounded-xl border-2 border-ink bg-surface px-3 py-3 text-lg leading-snug placeholder:text-ink/65"
          />
          <NeoButton
            ref={sheetButton}
            tone="marker"
            aria-label="Phrases rapides"
            title="Phrases rapides"
            onClick={() => setIsSheetOpen(true)}
            className="flex size-13 items-center justify-center p-0!"
          >
            <Papicon name="bolt" />
          </NeoButton>
        </div>
        <NeoButton
          type="submit"
          tone="crimson"
          disabled={speech.state === "idle" && isEmpty}
          className="flex min-h-13 w-full items-center justify-center gap-2 text-lg tracking-wide"
        >
          <Papicon name={speech.state === "idle" ? "volume" : "stop"} />
          {SPEAK_LABELS[speech.state]}
        </NeoButton>
      </form>
    </section>
  );
}
