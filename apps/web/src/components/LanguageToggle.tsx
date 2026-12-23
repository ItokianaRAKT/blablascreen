import type { Language } from "@blablascreen/ai-core";

const LANGUAGES = [
  ["fr", "Français"],
  ["mg", "Malagasy"],
] as const;

export function LanguageToggle({
  value,
  onChange,
}: {
  value: Language;
  onChange: (language: Language) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Langue"
      className="flex overflow-hidden rounded-xl border-2 border-ink bg-surface shadow-neo"
    >
      {LANGUAGES.map(([language, name]) => (
        <button
          key={language}
          type="button"
          aria-label={name}
          aria-pressed={value === language}
          onClick={() => onChange(language)}
          className="min-h-11 min-w-11 cursor-pointer font-bold uppercase -outline-offset-4 aria-pressed:bg-ink aria-pressed:text-paper aria-pressed:outline-paper"
        >
          {language}
        </button>
      ))}
    </div>
  );
}
