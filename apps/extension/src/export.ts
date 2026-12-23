import { toBubbles, toMarkdown, toSrt, withoutRepeats, type Session } from "@blablascreen/ai-core";
import { downloadText } from "@blablascreen/ui";
import type { StoredSession } from "./state";

export function toSession({ id, createdAt, title, segments, summary }: StoredSession): Session {
  const last = segments.at(-1);
  return {
    id,
    createdAt,
    title,
    durationSeconds: last && (last.startedAt - createdAt) / 1000 + last.seconds,
    languages: [...new Set(withoutRepeats(segments).map(({ language }) => language))],
    messages: toBubbles(segments).map(({ speaker, text, startedAt }) => ({
      speaker,
      text,
      at: startedAt,
    })),
    bullets: summary?.bullets ?? [],
    keywords: summary?.keywords ?? [],
  };
}

export function exportSession(session: StoredSession, format: "md" | "srt") {
  // shortcut: subtitles are timed from the start of the capture, so they only match the video if it
  // was captured from its beginning without a pause; read the player's clock when users need more.
  const text =
    format === "md" ? toMarkdown(toSession(session)) : toSrt(session.segments, session.createdAt);
  downloadText(text, session.createdAt, format);
}
