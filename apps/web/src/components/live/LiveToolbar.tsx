"use client";

import { LanguageToggle } from "../LanguageToggle";
import { NeoButton } from "../neo";
import { Papicon } from "../Papicon";
import { useLive } from "./LiveProvider";

const SAVE_LABELS = {
  unsaved: "Enregistrer la séance",
  saving: "Enregistrement…",
  saved: "Séance enregistrée",
  failed: "Échec, enregistrer à nouveau",
};

export function LiveToolbar() {
  const { transcript, isListening, setIsListening, saveState, save, clear } = useLive();
  const isSaved = saveState === "saved";
  return (
    <div
      className="flex items-center gap-2"
      // Keeps the focus in the text field: losing it brings the tabs back on a short screen, which
      // would move these buttons away from the finger.
      onMouseDown={(event) => event.preventDefault()}
    >
      <LanguageToggle />
      <NeoButton
        onClick={() => setIsListening(!isListening)}
        className="flex min-w-0 flex-1 items-center justify-center gap-2 px-2!"
      >
        <Papicon name={isListening ? "pause" : "microphone"} className="size-5" />
        {isListening ? "Pause" : "Écouter"}
      </NeoButton>
      {transcript && (
        <NeoButton
          tone={isSaved ? "marker" : "surface"}
          aria-label={SAVE_LABELS[saveState]}
          title={SAVE_LABELS[saveState]}
          disabled={saveState === "saving"}
          onClick={() => !isSaved && void save()}
          className="flex items-center px-2.5!"
        >
          <Papicon name={isSaved ? "check" : "archive"} className="size-5" />
        </NeoButton>
      )}
      {transcript && !isListening && (
        <NeoButton
          aria-label="Effacer la séance"
          title="Effacer la séance"
          onClick={() => {
            if (isSaved || confirm("Effacer cette séance sans l'enregistrer ?")) clear();
          }}
          className="flex items-center px-2.5!"
        >
          <Papicon name="trash" className="size-5" />
        </NeoButton>
      )}
      <span role="status" className="sr-only">
        {transcript && saveState !== "unsaved" && SAVE_LABELS[saveState]}
      </span>
    </div>
  );
}
