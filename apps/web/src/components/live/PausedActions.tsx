"use client";

import { Icon, NeoButton } from "@blablascreen/ui";
import { useState } from "react";
import { SignInPrompt } from "../SignInPrompt";
import { useLive } from "./LiveProvider";

const SAVE_LABELS = {
  unsaved: "Enregistrer",
  saving: "Enregistrement…",
  saved: "Enregistrée",
  failed: "Réessayer",
};

/** What to do with the conversation once the microphone is off. */
export function PausedActions() {
  const { transcript, isListening, setIsListening, saveState, save, clear, canSave } = useLive();
  const [isAsking, setIsAsking] = useState(false);
  if (!transcript || isListening) return null;
  const isSaved = saveState === "saved";
  return (
    <div className="shrink-0 space-y-3 group-has-[[data-sheet]]/app:hidden">
      {isAsking && !canSave && (
        <SignInPrompt next="/">
          Connecte-toi pour enregistrer et retrouver tes sessions
        </SignInPrompt>
      )}
      <div className="flex gap-2 text-sm">
        <NeoButton tone="crimson" className="flex-1" onClick={() => setIsListening(true)}>
          <Icon name="microphone" />
          Écouter
        </NeoButton>
        <NeoButton
          tone={isSaved ? "marker" : "surface"}
          className="flex-1"
          disabled={saveState === "saving"}
          onClick={() => {
            if (!canSave) setIsAsking(true);
            else if (!isSaved) void save();
          }}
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
    </div>
  );
}
