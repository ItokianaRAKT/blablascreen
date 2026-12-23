"use client";

import type { LiveSummary } from "@blablascreen/ai-core";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { explain, summarize } from "../../lib/api";
import { startCaptions } from "../../lib/captions";
import { MuteSwitch } from "../../lib/mute";
import { updateSettings, useSettings } from "../../lib/settings";
import { useSpeech } from "../../lib/speech";
import { saveSession } from "../../lib/storage";
import {
  countWords,
  heardBefore,
  lastSeconds,
  newReply,
  toBubbles,
  toText,
  totalSeconds,
  upsert,
  type Segment,
} from "../../lib/transcript";

// Groq's free tier allows 100 summaries a day.
const SUMMARY_EVERY_MS = 60_000;
const SUMMARY_MIN_NEW_WORDS = 40;
const SUMMARY_WINDOW_SECONDS = 180;
const CONTEXT_LENGTH = 400;

type SaveState = "unsaved" | "saving" | "saved" | "failed";

function useLiveSession() {
  const { language } = useSettings();
  const [mute] = useState(() => new MuteSwitch());
  const speech = useSpeech(mute);
  const [isListening, setIsListening] = useState(false);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [interim, setInterim] = useState("");
  const [notice, setNotice] = useState("");
  const [summary, setSummary] = useState<LiveSummary | null>(null);
  const [summaryError, setSummaryError] = useState("");
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("unsaved");
  const [session, setSession] = useState(() => ({ id: "", createdAt: 0 }));

  // Read by callbacks that outlive a render.
  const latest = useRef(segments);
  // Changes when the text is cleared, so that late answers are dropped.
  const generation = useRef(0);
  const saves = useRef(0);
  const summarized = useRef({ at: 0, words: 0 });

  const change = useCallback((next: Segment[]) => {
    latest.current = next;
    setSegments(next);
  }, []);

  const bubbles = useMemo(() => toBubbles(segments), [segments]);
  const transcript = useMemo(() => toText(segments), [segments]);

  useEffect(() => setSaveState("unsaved"), [transcript]);

  useEffect(() => {
    if (!isListening) return;
    const controller = new AbortController();
    const started = generation.current;
    const isCurrent = () => generation.current === started;
    setNotice("");
    startCaptions(
      language,
      {
        onSegment: (segment) => isCurrent() && change(upsert(latest.current, segment)),
        onInterim: (text) => isCurrent() && setInterim(text),
        onNotice: (text) => isCurrent() && setNotice(text),
        onEnd: () => setIsListening(false),
        getContext: (id) => toText(heardBefore(latest.current, id)).slice(-CONTEXT_LENGTH),
      },
      mute,
      controller.signal,
    );
    return () => controller.abort();
  }, [isListening, language, change, mute]);

  // Reading does not touch the screen, so it would turn off.
  useEffect(() => {
    if (!isListening || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | undefined;
    let isOver = false;
    const keepAwake = async () => {
      if (document.visibilityState !== "visible") return;
      const next = await navigator.wakeLock.request("screen").catch(() => undefined);
      if (isOver) void next?.release();
      else lock = next;
    };
    void keepAwake();
    document.addEventListener("visibilitychange", keepAwake);
    return () => {
      isOver = true;
      document.removeEventListener("visibilitychange", keepAwake);
      void lock?.release();
    };
  }, [isListening]);

  useEffect(() => {
    const words = countWords(transcript);
    const { at, words: wordsThen } = summarized.current;
    if (words - wordsThen < SUMMARY_MIN_NEW_WORDS || Date.now() - at < SUMMARY_EVERY_MS) return;
    summarized.current = { at: Date.now(), words };
    const started = generation.current;
    const recent = lastSeconds(latest.current, SUMMARY_WINDOW_SECONDS);
    summarize(toText(recent), Math.max(totalSeconds(recent), 1), language).then(
      (next) => {
        if (generation.current !== started) return;
        setSummaryError("");
        setSummary((previous) => {
          // Only when speech gets fast, so that a card the user closed stays closed.
          if (next.detectedPace === "fast" && previous?.detectedPace !== "fast") {
            setIsSummaryOpen(true);
          }
          return next;
        });
      },
      (error: unknown) => generation.current === started && setSummaryError(explain(error)),
    );
  }, [transcript, language]);

  useEffect(() => {
    if (!transcript || saveState === "saved") return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [transcript, saveState]);

  /** Speaks for the user, and shows it in the conversation. */
  const say = (text: string) =>
    speech.speak(text, language, () => change(upsert(latest.current, newReply(text))));

  async function save() {
    const thisSave = ++saves.current;
    const started = generation.current;
    const { id, createdAt } = session.id
      ? session
      : { id: crypto.randomUUID(), createdAt: Date.now() };
    setSession({ id, createdAt });
    setSaveState("saving");
    const record = {
      id,
      createdAt,
      language,
      transcript,
      bullets: summary?.bullets ?? [],
      keywords: summary?.keywords ?? [],
    };
    try {
      await saveSession(record);
    } catch {
      setSaveState("failed");
      setNotice("La séance n'a pas pu être enregistrée. Réessayez.");
      return;
    }
    // More may have been said while it was being written.
    const isUnchanged = () =>
      generation.current === started && toText(latest.current) === transcript;
    if (isUnchanged()) setSaveState("saved");
    // The live summary only covers the last minutes, so a full one replaces it when it comes.
    try {
      const { bullets, keywords } = await summarize(
        transcript,
        Math.max(totalSeconds(segments), 1),
        language,
      );
      // A newer save holds more text.
      if (saves.current === thisSave) await saveSession({ ...record, bullets, keywords });
    } catch {
      // The session is already saved with the live summary.
    }
  }

  function clear() {
    generation.current++;
    summarized.current = { at: 0, words: 0 };
    change([]);
    setInterim("");
    setNotice("");
    setSummary(null);
    setSummaryError("");
    setIsSummaryOpen(false);
    setSession({ id: "", createdAt: 0 });
  }

  return {
    language,
    setLanguage: (next: typeof language) => updateSettings({ language: next }),
    speech,
    say,
    /** False while the app itself is speaking. */
    isHearing: isListening && speech.state !== "speaking",
    isListening,
    setIsListening,
    bubbles,
    transcript,
    interim,
    notice,
    summary,
    summaryError,
    isSummaryOpen,
    setIsSummaryOpen,
    saveState,
    save,
    clear,
  };
}

const LiveContext = createContext<ReturnType<typeof useLiveSession> | null>(null);

/** Lives in the layout, so that captions go on while the user opens another page. */
export function LiveProvider({ children }: { children: ReactNode }) {
  return <LiveContext value={useLiveSession()}>{children}</LiveContext>;
}

export function useLive() {
  const live = use(LiveContext);
  if (!live) throw new Error("useLive needs a LiveProvider");
  return live;
}
