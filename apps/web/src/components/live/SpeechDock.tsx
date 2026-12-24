"use client";

import { useEffect, useRef, useState } from "react";
import { suggestPhrases } from "../../lib/api";
import { explain } from "@blablascreen/ai-core";
import { ClearButton, Icon, NeoButton } from "@blablascreen/ui";
import { listPhrases, onSaved, type CustomPhrase } from "../../lib/storage";
import { useLive } from "./LiveProvider";
import { PhraseSheet } from "./PhraseSheet";

const CONTEXT_LENGTH = 400;

const SPEAK_LABELS = { idle: "PARLER", loading: "ANNULER", speaking: "ARRÊTER" };

export function SpeechDock() {
  const { language, transcript, speech, say } = useLive();
  const [text, setText] = useState("");
  /** The sentences made from the user's draft, and the one shown. */
  const [rephrased, setRephrased] = useState<{ draft: string; candidates: string[] }>();
  const [isRephrasing, setIsRephrasing] = useState(false);
  const [status, setStatus] = useState("");
  const [custom, setCustom] = useState<CustomPhrase[]>([]);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const sheetButton = useRef<HTMLButtonElement>(null);
  const request = useRef<AbortController>(undefined);

  const [shownLanguage, setShownLanguage] = useState(language);
  if (shownLanguage !== language) {
    // A sentence in the other language would be read with the wrong voice.
    setShownLanguage(language);
    if (rephrased?.candidates.includes(text)) setText(rephrased.draft);
    setRephrased(undefined);
  }

  useEffect(() => {
    const load = () =>
      listPhrases().then(setCustom, () => setStatus("Impossible de lire vos phrases."));
    void load();
    return onSaved((source) => source === "sync" && void load());
  }, []);

  // An answer in the other language, or for a closed page, is no longer needed.
  useEffect(() => () => request.current?.abort(), [language]);

  function type(value: string) {
    request.current?.abort();
    setText(value);
    setStatus("");
  }

  /** Replaces the draft with a sentence, then with the next one at each click. */
  async function rephrase() {
    const candidates = rephrased?.candidates ?? [];
    const shown = candidates.indexOf(text);
    if (shown >= 0) return setText(candidates[(shown + 1) % candidates.length]!);

    const controller = new AbortController();
    request.current = controller;
    setIsRephrasing(true);
    setStatus("Reformulation…");
    try {
      const context = transcript.slice(-CONTEXT_LENGTH);
      const next = await suggestPhrases(text.trim(), language, context, controller.signal);
      if (controller.signal.aborted) return;
      setRephrased({ draft: text, candidates: next });
      setText(next[0]!);
      setStatus("");
    } catch (failure) {
      if (!controller.signal.aborted) setStatus(explain(failure));
    } finally {
      setIsRephrasing(false);
      if (controller.signal.aborted) setStatus("");
    }
  }

  async function submit() {
    if (speech.state !== "idle") return speech.stop();
    const said = text;
    request.current?.abort();
    if (!(await say(said.trim()))) return;
    // Ready for the next reply, unless the user already started it.
    setText((current) => (current === said ? "" : current));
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
  const isLoadingVoice = speech.state === "loading" && language === "mg";
  const message = speech.error || (isLoadingVoice ? "Chargement de la voix malgache…" : status);

  return (
    <section
      aria-label="Parler"
      className="-mx-4 shrink-0 space-y-3 border-t-2 border-ink bg-paper px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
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
              placeholder="Écris tes mots-clés ou ta phrase..."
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
        {/* Wraps when large text leaves no room for both. */}
        <div className="flex flex-wrap gap-2.5">
          <NeoButton
            disabled={isEmpty || isRephrasing || speech.state !== "idle"}
            onClick={() => void rephrase()}
            className="min-h-12 flex-2"
          >
            <Icon name="sparkles" />
            Reformuler
          </NeoButton>
          <NeoButton
            type="submit"
            tone="crimson"
            disabled={speech.state === "idle" && isEmpty}
            className="min-h-12 flex-3"
          >
            <Icon name={speech.state === "idle" ? "volume" : "stop"} />
            {SPEAK_LABELS[speech.state]}
          </NeoButton>
        </div>
      </form>
    </section>
  );
}
