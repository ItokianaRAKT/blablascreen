"use client";

import { Icon } from "../Icon";
import { NeoButton } from "../neo";
import { useLive } from "./LiveProvider";

const SAVE_LABELS = {
  unsaved: "Enregistrer",
  saving: "Enregistrement…",
  saved: "Enregistrée",
  failed: "Réessayer",
};

/** What to do with the conversation once the microphone is off. */
export function PausedActions() {
  const { transcript, isListening, setIsListening, saveState, save, clear } = useLive();
  if (!transcript || isListening) return null;
  const isSaved = saveState === "saved";
  return (
    <div className="flex shrink-0 gap-2 text-sm group-has-[[data-sheet]]/app:hidden">
      <NeoButton tone="crimson" className="flex-1" onClick={() => setIsListening(true)}>
        <Icon name="microphone" />
        Écouter
      </NeoButton>
      <NeoButton
        tone={isSaved ? "marker" : "surface"}
        className="flex-1"
        disabled={saveState === "saving"}
        onClick={() => !isSaved && void save()}
      >
        <Icon name={isSaved ? "check" : "save"} />
        <span aria-live="polite">{SAVE_LABELS[saveState]}</span>
      </NeoButton>
      <NeoButton
        aria-label="Effacer la conversation"
        onClick={() => {
          if (isSaved || confirm("Effacer cette conversation sans l'enregistrer ?")) clear();
        }}
      >
        <Icon name="trash" />
      </NeoButton>
    </div>
  );
}
