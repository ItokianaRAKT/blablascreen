"use client";

import { NeoButton } from "../neo";
import { useLive } from "./LiveProvider";

const SAVE_LABELS = {
  unsaved: "Enregistrer la séance",
  saving: "Enregistrement…",
  saved: "Séance enregistrée",
  failed: "Échec, réessayer",
};

export function SessionActions() {
  const { transcript, isListening, saveState, save, clear } = useLive();
  if (!transcript) return null;
  return (
    <div className="flex gap-2 text-sm">
      <NeoButton
        className="flex-1"
        disabled={saveState === "saving" || saveState === "saved"}
        onClick={save}
      >
        <span aria-live="polite">{SAVE_LABELS[saveState]}</span>
      </NeoButton>
      {!isListening && (
        <NeoButton
          onClick={() => {
            if (saveState === "saved" || confirm("Effacer cette séance sans l'enregistrer ?")) {
              clear();
            }
          }}
        >
          Effacer
        </NeoButton>
      )}
    </div>
  );
}
