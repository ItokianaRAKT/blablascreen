import type { ComponentProps } from "react";
import { Icon, type IconName } from "./Icon";

const TONES = {
  surface: "bg-surface text-ink",
  marker: "bg-marker text-ink",
  crimson: "bg-crimson text-white",
  ink: "bg-ink text-white",
};

type Tone = { tone?: keyof typeof TONES };

export function NeoCard({
  tone = "surface",
  className = "",
  ...props
}: ComponentProps<"section"> & Tone) {
  return (
    <section
      className={`rounded-xl border-2 border-ink shadow-neo ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}

export function NeoButton({
  tone = "surface",
  className = "",
  ...props
}: ComponentProps<"button"> & Tone) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-ink px-3 font-semibold shadow-neo transition-[translate,box-shadow] duration-75 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}

/** The heading of a card: an icon and a title in capitals. */
export function NeoTitle({ icon, children }: { icon: IconName; children: string }) {
  return (
    <h2 className="flex items-center gap-2 text-[0.9375rem] font-semibold uppercase">
      <Icon name={icon} />
      {children}
    </h2>
  );
}

/** One choice among a few, shown as a pill. */
export function NeoChip({
  isActive,
  tone = "marker",
  className = "",
  ...props
}: ComponentProps<"button"> & { isActive: boolean; tone?: "marker" | "ink" }) {
  const active = tone === "ink" ? "bg-ink text-white" : "bg-marker text-ink shadow-neo-sm";
  return (
    <button
      type="button"
      aria-pressed={isActive}
      className={`relative min-h-8.5 shrink-0 rounded-full border-[1.5px] border-ink px-3 text-sm font-medium after:absolute after:-inset-1.5 ${isActive ? active : "bg-surface text-ink"} ${className}`}
      {...props}
    />
  );
}

export function Tags({ words, className = "" }: { words: string[]; className?: string }) {
  if (words.length === 0) return null;
  return (
    <ul aria-label="Mots-clés" className={`flex flex-wrap gap-2 text-[0.8125rem] ${className}`}>
      {words.map((word) => (
        <li key={word} className="rounded-lg border border-ink/30 px-2 py-0.5">
          #{word}
        </li>
      ))}
    </ul>
  );
}

/** Empties a text field. */
export function ClearButton({ className = "", ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label="Effacer le texte"
      className={`relative flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-white after:absolute after:-inset-3 ${className}`}
      {...props}
    >
      <Icon name="cross" className="size-3.5" />
    </button>
  );
}
