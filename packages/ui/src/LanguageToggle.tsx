import type { Language } from "@blablascreen/ai-core";

/** A light switch between the two languages. */
export function LanguageToggle({
  language,
  onChange,
}: {
  language: Language;
  onChange: (language: Language) => void;
}) {
  const isFrench = language === "fr";
  const side = (isActive: boolean) =>
    `flex h-7 min-w-7 items-center justify-center rounded-full px-1 transition-colors ${isActive ? "bg-ink text-white" : "text-muted"}`;
  return (
    <button
      type="button"
      aria-label={
        isFrench
          ? "FR / MG : français. Passer au malgache"
          : "FR / MG : malgache. Passer au français"
      }
      onClick={() => onChange(isFrench ? "mg" : "fr")}
      className="relative flex shrink-0 items-center gap-0.5 rounded-full border-2 border-ink bg-surface px-0.5 text-[0.8125rem] font-medium after:absolute after:-inset-2 active:translate-y-px"
    >
      <span className={side(isFrench)}>FR</span>
      <span className="text-muted">/</span>
      <span className={side(!isFrench)}>MG</span>
    </button>
  );
}
