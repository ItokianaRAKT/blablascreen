import type { Language } from "@blablascreen/ai-core";
import { explain, transcribeAudio } from "./api";
import type { MuteSwitch } from "./mute";
import { findRecognition, recognizeFrench } from "./recognition";
import { recordChunks } from "./recorder";
import type { Segment } from "./transcript";

export interface CaptionEvents {
  /** A new segment, or a better text for one already given. */
  onSegment: (segment: Segment) => void;
  /** Words still being recognized. */
  onInterim: (text: string) => void;
  /** A message for the user, or "" to clear it. */
  onNotice: (text: string) => void;
  /** Listening stopped by itself. */
  onEnd: () => void;
  /** What was said before this segment, which helps with names. */
  getContext: (segmentId: string) => string;
}

// Groq's free tier allows 100 requests a day, so 25 seconds each gives about 40 minutes.
const FRENCH = { minMs: 25_000, maxMs: 28_000, overlapMs: 0 };
// At most 15 requests a minute.
const MALAGASY = { minMs: 4_000, maxMs: 4_000, overlapMs: 500 };

/** Shown where speech was heard but could not be read, so that the reader can ask again. */
const MISSING = "[passage non transcrit]";
const SLOW_NOTICE =
  "Sous-titres instantanés indisponibles dans ce navigateur : le texte arrive toutes les 25 secondes.";

function explainMicrophone(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") {
    return "Micro refusé. Autorisez-le dans les réglages du navigateur, puis réessayez.";
  }
  return name === "NotFoundError" ? "Aucun micro trouvé." : "Le micro n'est pas disponible.";
}

/** Captions the microphone until `signal` aborts. The last texts may arrive a little after. */
export function startCaptions(
  language: Language,
  events: CaptionEvents,
  mute: MuteSwitch,
  signal: AbortSignal,
) {
  const caption = language === "fr" ? captionFrench : captionMalagasy;
  const record = caption(events, mute, signal);
  record.catch((error: unknown) => {
    if (signal.aborted) return;
    events.onNotice(explainMicrophone(error));
    events.onEnd();
  });
}

function onLost(events: CaptionEvents) {
  events.onNotice("Le micro a été débranché.");
  events.onEnd();
}

async function captionMalagasy(events: CaptionEvents, mute: MuteSwitch, signal: AbortSignal) {
  await recordChunks(
    {
      ...MALAGASY,
      onLost: () => onLost(events),
      onChunk: async ({ audio, startedAt, hasSpeech }) => {
        if (!hasSpeech) return;
        const segment = {
          id: crypto.randomUUID(),
          speaker: "other" as const,
          language: "mg" as const,
          startedAt,
          text: "",
          seconds: MALAGASY.minMs / 1000,
          overlaps: true,
          isFinal: true,
        };
        // Holds its place, because answers may arrive out of order.
        events.onSegment(segment);
        try {
          const text = await transcribeAudio(audio, "mg", events.getContext(segment.id));
          events.onSegment({ ...segment, text });
          events.onNotice("");
        } catch (error) {
          events.onSegment({ ...segment, text: MISSING });
          events.onNotice(explain(error));
        }
      },
    },
    mute,
    signal,
  );
}

/** An iPad says it is a Mac, but no Mac has a touch screen. */
export const isPhoneOrTablet = ({ userAgent, maxTouchPoints }: Navigator) =>
  /Android|iPhone|iPad/.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1);

/** What was said during one recording. */
interface Part {
  id: string;
  startedAt: number;
  /** Set when its recording ends. */
  seconds?: number;
  live: string;
  isClean: boolean;
}

const newPart = (): Part => ({
  id: crypto.randomUUID(),
  startedAt: performance.now(),
  live: "",
  isClean: false,
});

/**
 * The browser gives text at once, and Groq replaces it with a better one after each recording.
 * If Groq fails, the browser's text stays.
 */
async function captionFrench(events: CaptionEvents, mute: MuteSwitch, signal: AbortSignal) {
  let current = newPart();
  // The part in which the sentence being recognized began: its final text may come after the cut.
  let speaking: Part | undefined;
  let isRecording = false;
  let notice = "";

  const show = (part: Part, text: string) =>
    events.onSegment({
      id: part.id,
      speaker: "other",
      language: "fr",
      startedAt: part.startedAt,
      text,
      seconds: part.seconds ?? (performance.now() - part.startedAt) / 1000,
      overlaps: false,
      isFinal: part.isClean,
    });

  const record = () => {
    isRecording = true;
    return recordChunks(
      {
        ...FRENCH,
        onLost: () => onLost(events),
        onChunk: async ({ audio, seconds, hasSpeech }) => {
          const part = current;
          part.seconds = seconds;
          current = newPart();
          if (!hasSpeech) return;
          try {
            const text = await transcribeAudio(audio, "fr", events.getContext(part.id));
            events.onNotice(notice);
            if (!text) return;
            part.isClean = true;
            show(part, text);
          } catch (error) {
            events.onNotice(explain(error));
            if (!part.live) show(part, MISSING);
          }
        },
      },
      mute,
      signal,
    );
  };

  // Without a recording to cut parts, what follows a reply needs a part of its own.
  mute.addEventListener(
    "change",
    () => {
      if (!mute.isMuted && !isRecording) current = newPart();
    },
    { signal },
  );

  const Recognition = findRecognition();
  if (!Recognition) {
    events.onNotice((notice = SLOW_NOTICE));
    return record();
  }

  // Phones give the microphone to one user at a time: recording would silence the live text.
  const isPhone = isPhoneOrTablet(navigator);
  recognizeFrench(
    Recognition,
    {
      // Android repeats words in continuous mode.
      continuous: !isPhone,
      onInterim: (text) => {
        if (text) speaking ??= current;
        events.onInterim(text);
      },
      onFinal: (text) => {
        const part = speaking ?? current;
        speaking = undefined;
        // The recording already gave these words.
        if (part.isClean) return;
        part.live = `${part.live} ${text}`.trim();
        show(part, part.live);
        if (!isRecording) current = newPart();
      },
      onFailure: () => {
        events.onNotice((notice = SLOW_NOTICE));
        if (isRecording) return;
        current = newPart();
        record().catch((error: unknown) => {
          events.onNotice(explainMicrophone(error));
          events.onEnd();
        });
      },
    },
    mute,
    signal,
  );
  if (!isPhone) await record();
}
