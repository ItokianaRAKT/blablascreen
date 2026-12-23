import type { Message, Session } from "./session";

const DAY_MS = 86_400_000;

export const formatTime = (at: number) =>
  new Date(at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

/** "Aujourd'hui, 14:20", "Hier, 10:05" or "20 déc., 09:00", with the year when it is another one. */
export function formatDate(at: number, now = Date.now()): string {
  const date = new Date(at);
  const today = new Date(now);
  const midnight = (day: Date) => new Date(day).setHours(0, 0, 0, 0);
  // Rounded, because a day lasts 23 or 25 hours when the clocks change.
  const daysAgo = Math.round((midnight(today) - midnight(date)) / DAY_MS);
  const year = date.getFullYear() === today.getFullYear() ? undefined : "numeric";
  const day =
    ["Aujourd'hui", "Hier"][daysAgo] ??
    date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year });
  return `${day}, ${formatTime(at)}`;
}

export function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return "< 1 min";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}

export const languageBadge = ({ languages }: Session) => languages.join(" / ").toUpperCase();

export const titleOf = ({ title, keywords }: Session) =>
  title || keywords.slice(0, 2).join(", ") || "Conversation";

export const describe = (session: Session) =>
  [
    formatDate(session.createdAt),
    languageBadge(session),
    session.durationSeconds !== undefined && formatDuration(session.durationSeconds),
  ]
    .filter(Boolean)
    .join(" · ");

export const speakerLabel = ({ speaker, at }: Message) =>
  [speaker === "me" ? "Moi" : "Interlocuteur", at !== undefined && formatTime(at)]
    .filter(Boolean)
    .join(" · ");

export const toPlainText = ({ messages }: Session) =>
  messages.map((message) => `${speakerLabel(message)} : ${message.text}`).join("\n");

export function toMarkdown(session: Session): string {
  const { bullets, keywords, messages } = session;
  const date = new Date(session.createdAt).toLocaleDateString("fr-FR", { dateStyle: "long" });
  return [
    `# ${titleOf(session)}`,
    // A file outlives "Aujourd'hui".
    `${date} · ${describe(session).split(", ").slice(1).join(", ")}`,
    bullets.length > 0 && `## Résumé\n\n${bullets.map((bullet) => `- ${bullet}`).join("\n")}`,
    keywords.length > 0 && `Mots-clés : ${keywords.join(", ")}`,
    "## Transcription",
    ...messages.map((message) => `**${speakerLabel(message)}** : ${message.text}`),
  ]
    .filter(Boolean)
    .join("\n\n")
    .concat("\n");
}

/** Lowercase without accents, one unit for one unit, so that positions match the original. */
const fold = (text: string) =>
  Array.from({ length: text.length }, (_, i) =>
    text[i]!.normalize("NFD").charAt(0).toLowerCase().charAt(0),
  ).join("");

/** Cuts text around each match. Matches are at odd positions. */
export function splitMatches(text: string, query: string): string[] {
  if (!query) return [text];
  const folded = fold(text);
  const wanted = fold(query);
  const pieces: string[] = [];
  let from = 0;
  for (let at = folded.indexOf(wanted); at >= 0; at = folded.indexOf(wanted, from)) {
    pieces.push(text.slice(from, at), text.slice(at, at + wanted.length));
    from = at + wanted.length;
  }
  return [...pieces, text.slice(from)];
}

export const countMatches = (texts: string[], query: string) =>
  texts.reduce((total, text) => total + (splitMatches(text, query).length - 1) / 2, 0);

export interface SessionFilter {
  query: string;
  language: "all" | "fr" | "mg";
  order: "newest" | "oldest";
}

/** @param sessions The newest first. */
export function filterSessions(
  sessions: Session[],
  { query, language, order }: SessionFilter,
): Session[] {
  const found = sessions.filter((session) => {
    const { languages, bullets, keywords, messages } = session;
    const texts = [titleOf(session), ...bullets, ...keywords, ...messages.map(({ text }) => text)];
    return (
      (language === "all" || languages.includes(language)) &&
      (!query || countMatches(texts, query) > 0)
    );
  });
  return order === "newest" ? found : found.reverse();
}
