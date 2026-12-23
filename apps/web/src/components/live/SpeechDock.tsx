"use client";

import { useEffect, useRef, useState } from "react";
import { explain, suggestPhrases } from "../../lib/api";
import { useSpeech } from "../../lib/speech";
import { NeoButton } from "../neo";
import { useLive } from "./LiveProvider";

const DEBOUNCE_MS = 900;
const MIN_KEYWORDS_LENGTH = 3;
const CONTEXT_LENGTH = 400;

const SPEAK_LABELS = { idle: "PARLER", loading: "ANNULER", speaking: "ARRÊTER" };

export function SpeechDock() {
  const { language, transcript } = useLive();
  const { state, error, speak, stop } = useSpeech();
  const [text, setText] = useState("");
  // Emptied once a sentence is picked: editing it must not ask for new ones.
  const [keywords, setKeywords] = useState("");
  const [isPicked, setIsPicked] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [status, setStatus] = useState("");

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
    setKeywords("");
  }

  function say() {
    if (state !== "idle") return stop();
    // Gives the room back to the captions.
    setSuggestions([]);
    void speak(text.trim(), language);
  }

  const message = error || (state === "loading" ? "Chargement de la voix malgache…" : status);

  return (
    <section
      aria-label="Parler"
      className="-mx-4 space-y-2 border-t-2 border-ink bg-paper px-4 pt-3"
    >
      {suggestions.length > 0 && (
        <ul
          aria-label="Phrases proposées"
          className="max-h-[28dvh] space-y-2 overflow-y-auto pr-1 pb-1"
        >
          {suggestions.map((sentence) => (
            <li key={sentence}>
              <NeoButton
                tone={sentence === text ? "marker" : "surface"}
                aria-pressed={sentence === text}
                onClick={() => pick(sentence)}
                className="w-full text-left font-sans text-pretty leading-snug font-semibold!"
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
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          say();
        }}
      >
        <textarea
          aria-label="Mots-clés ou phrase à dire"
          placeholder={language === "fr" ? "bonjour carte…" : "salama karatra…"}
          rows={1}
          maxLength={500}
          value={text}
          onChange={(event) => type(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (text.trim()) say();
          }}
          className="field-sizing-content max-h-32 min-h-13 min-w-0 flex-1 resize-none rounded-xl border-2 border-ink bg-surface px-3 py-3 text-lg leading-snug placeholder:text-ink/65"
        />
        <NeoButton
          type="submit"
          tone="crimson"
          disabled={state === "idle" && !text.trim()}
          className="min-h-13 text-lg tracking-wide"
        >
          {SPEAK_LABELS[state]}
        </NeoButton>
      </form>
    </section>
  );
}
