"use client";

import { LanguageToggle } from "../LanguageToggle";
import { NeoBadge, NeoButton } from "../neo";
import { useLive } from "./LiveProvider";

export function LiveHeader() {
  const { language, setLanguage, isListening, setIsListening } = useLive();
  return (
    <header className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3">
        <h1 className="text-xl font-bold tracking-tight">BlaBlaScreen</h1>
        <NeoBadge role="status">
          <span
            className={`size-2.5 rounded-full border border-ink ${isListening ? "bg-crimson motion-safe:animate-pulse" : "bg-surface"}`}
          />
          {isListening ? "Écoute..." : "En pause"}
        </NeoBadge>
      </div>
      <div className="flex items-center gap-2">
        <LanguageToggle value={language} onChange={setLanguage} />
        <NeoButton
          tone={isListening ? "crimson" : "surface"}
          aria-label={isListening ? "Mettre en pause" : "Démarrer l'écoute"}
          onClick={() => setIsListening(!isListening)}
          className="px-2.5!"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-6 fill-none stroke-current stroke-[2.5] [stroke-linecap:round]"
          >
            <path
              d={
                isListening
                  ? "M8 5v14M16 5v14"
                  : "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3"
              }
            />
          </svg>
        </NeoButton>
      </div>
    </header>
  );
}
