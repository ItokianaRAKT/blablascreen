import type { Session } from "./storage";

export const LANGUAGE_LABELS = { fr: "Français", mg: "Malagasy" };

export const formatDate = (createdAt: number) =>
  new Date(createdAt).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });

export function toFile(session: Session, format: "md" | "txt"): string {
  const isMarkdown = format === "md";
  const title = (level: string, text: string) => (isMarkdown ? `${level} ${text}` : text);
  const { bullets, keywords, transcript } = session;
  return [
    title("#", `Séance du ${formatDate(session.createdAt)}`),
    `Langue : ${LANGUAGE_LABELS[session.language]}`,
    bullets.length > 0 && title("##", "Résumé"),
    bullets.map((bullet) => `- ${bullet}`).join("\n"),
    keywords.length > 0 && `Mots-clés : ${keywords.join(", ")}`,
    title("##", "Transcription"),
    // One newline does not start a paragraph in Markdown.
    transcript.replaceAll("\n", "\n\n"),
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

export const matches = (text: string, query: string) => fold(text).includes(fold(query));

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
