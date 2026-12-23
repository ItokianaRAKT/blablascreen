import type { ComponentProps } from "react";

const TONES = {
  surface: "bg-surface text-ink",
  marker: "bg-marker text-charcoal",
  crimson: "bg-crimson text-charcoal",
};

type Tone = { tone?: keyof typeof TONES };

export function NeoCard({
  tone = "surface",
  className = "",
  ...props
}: ComponentProps<"div"> & Tone) {
  return (
    <div
      className={`rounded-2xl border-2 border-ink p-4 shadow-neo ${TONES[tone]} ${className}`}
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
      className={`min-h-11 cursor-pointer rounded-xl border-2 border-ink px-4 py-2 font-bold shadow-neo transition-[translate,box-shadow] duration-75 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}

export function NeoBadge({
  tone = "surface",
  className = "",
  ...props
}: ComponentProps<"span"> & Tone) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-2.5 py-0.5 font-display text-sm font-bold ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}
