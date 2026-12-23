import {
  countWords,
  explain,
  heardBefore,
  lastSeconds,
  MuteSwitch,
  recordChunks,
  toDate,
  toText,
  totalSeconds,
  upsert,
  type createClient,
  type RecorderOptions,
  type Segment,
} from "@blablascreen/ai-core";
import type { Capture, Settings, StoredSession } from "./state";

// shortcut: Groq's free tier allows 100 requests a day, so 8 seconds each gives about 13 minutes
// of French; raise it, or add keys, when that is too short.
const CHUNKS = {
  fr: { minMs: 8_000, maxMs: 8_000, overlapMs: 500 },
  mg: { minMs: 4_000, maxMs: 4_000, overlapMs: 500 },
};
const CONTEXT_LENGTH = 400;
const SUMMARY_EVERY_MS = 60_000;
const SUMMARY_MIN_NEW_WORDS = 40;
const SUMMARY_WINDOW_SECONDS = 180;
/** How long a recorder may take to deliver its last chunk. */
const LAST_CHUNK_MS = 500;

/** Shown where speech was heard but could not be read. */
const MISSING = "[passage non transcrit]";

interface Events {
  onChange: (session: StoredSession) => Promise<unknown>;
  /** A message for the user, or "" to clear it. */
  onNotice: (notice: string) => Promise<unknown>;
  onStop: () => Promise<unknown>;
}

export interface TabCaptions {
  /** Starts again in the language of the settings. */
  listen: () => void;
  stop: () => void;
  /** Resolves when the last answer has come after the stop. */
  finished: Promise<void>;
}

/** Captions the sound of a tab, and keeps playing it: a captured tab is silent otherwise. */
export function captionTab(
  stream: MediaStream,
  { sessionId, title }: Capture,
  { transcribeAudio, summarize }: ReturnType<typeof createClient>,
  getSettings: () => Settings,
  { onChange, onNotice, onStop }: Events,
): TabCaptions {
  const session: StoredSession = {
    id: sessionId,
    createdAt: Date.now(),
    title,
    segments: [],
    summary: null,
  };
  const speakers = new AudioContext();
  speakers.createMediaStreamSource(stream).connect(speakers.destination);

  const answers = new Set<Promise<void>>();
  let summarized = { at: 0, words: 0 };
  let recording = new AbortController();
  let isStopped = false;
  let finish: () => void;
  const finished = new Promise<void>((resolve) => (finish = resolve));

  /** What can be summarized, or help to read what follows. */
  const readable = () => session.segments.filter(({ text }) => text !== MISSING);

  async function updateSummary(isLast = false) {
    const { mode, language } = getSettings();
    if (mode !== "reunion") return;
    const words = countWords(toText(readable()));
    const isDue =
      words - summarized.words >= SUMMARY_MIN_NEW_WORDS &&
      Date.now() - summarized.at >= SUMMARY_EVERY_MS;
    if (isLast ? words === summarized.words : !isDue) return;
    const turn = (summarized = { at: Date.now(), words });
    const heard = isLast ? readable() : lastSeconds(readable(), SUMMARY_WINDOW_SECONDS);
    try {
      const summary = await summarize(toText(heard), Math.max(totalSeconds(heard), 1), language);
      // A later summary knows more.
      if (turn !== summarized) return;
      session.summary = summary;
      await onChange(session);
    } catch (error) {
      await onNotice(`Résumé non mis à jour. ${explain(error)}`);
    }
  }

  async function transcribe(audio: Blob, segment: Segment) {
    // Holds its place, because answers may arrive out of order.
    session.segments = upsert(session.segments, segment);
    let text = MISSING;
    try {
      const context = toText(heardBefore(readable(), segment.id)).slice(-CONTEXT_LENGTH);
      text = await transcribeAudio(audio, segment.language, context);
      await onNotice("");
    } catch (error) {
      await onNotice(explain(error));
    }
    if (!text) return;
    session.segments = upsert(session.segments, { ...segment, text });
    await onChange(session);
    if (!isStopped) await updateSummary();
  }

  function listen() {
    recording.abort();
    recording = new AbortController();
    const { language } = getSettings();
    const onChunk: RecorderOptions["onChunk"] = ({ audio, startedAt, seconds, hasSpeech }) => {
      if (!hasSpeech) return;
      const answer = transcribe(audio, {
        id: crypto.randomUUID(),
        speaker: "other",
        language,
        startedAt: toDate(startedAt),
        text: "",
        seconds,
        overlaps: true,
        isFinal: true,
      }).finally(() => answers.delete(answer));
      answers.add(answer);
    };
    recordChunks(
      stream,
      { ...CHUNKS[language], onChunk, onLost: stop },
      new MuteSwitch(),
      recording.signal,
    );
  }

  async function stop() {
    if (isStopped) return;
    isStopped = true;
    recording.abort();
    // Gives the sound back to the tab.
    stream.getTracks().forEach((track) => track.stop());
    void speakers.close();
    await onStop();
    await new Promise((resolve) => setTimeout(resolve, LAST_CHUNK_MS));
    await Promise.all(answers);
    await updateSummary(true);
    finish();
  }

  listen();
  return { listen, stop: () => void stop(), finished };
}
