import { NeoButton, NeoCard, NeoTitle } from "@blablascreen/ui";
import { captionStyle, lastCaption } from "../overlay";
import type { Settings, StoredSession } from "../state";
import { updateSettings } from "../store";

const CHOICES = [
  {
    name: "captionSize",
    label: "Taille",
    options: [
      ["M", "M"],
      ["L", "L"],
      ["XL", "XL"],
    ],
  },
  {
    name: "captionBackground",
    label: "Style du fond",
    options: [
      ["black", "Noir"],
      ["paper", "Papier"],
      ["clear", "Transparent"],
    ],
  },
  {
    name: "captionPosition",
    label: "Position",
    options: [
      ["bottom", "Bas"],
      ["top", "Haut"],
    ],
  },
] as const;

/** Smaller than on the page, in the same proportions. */
const PREVIEW_SIZES = { M: "0.8125rem", L: "1rem", XL: "1.25rem" };

export function VideoMode({
  settings,
  session,
  isBlocked,
}: {
  settings: Settings;
  session: StoredSession | undefined;
  isBlocked: boolean;
}) {
  return (
    <div className="-mx-3.5 min-h-0 flex-1 space-y-3 overflow-y-auto px-3.5 pb-4">
      {isBlocked && (
        <p role="status" className="rounded-xl border-2 border-ink bg-surface px-3 py-2 text-sm">
          Les sous-titres ne peuvent pas s'afficher sur cette page. Cliquez sur l'icône BlaBlaScreen
          de la barre d'outils pour les autoriser, ou lisez-les dans l'aperçu.
        </p>
      )}
      <NeoCard className="space-y-3 p-3">
        <NeoTitle icon="captions">Apparence des sous-titres</NeoTitle>
        {CHOICES.map(({ name, label, options }) => (
          <div key={name} role="group" aria-label={label}>
            <p className="mb-1 text-sm">{label}</p>
            <div className="flex gap-2">
              {options.map(([value, text]) => {
                const isActive = settings[name] === value;
                return (
                  <NeoButton
                    key={value}
                    tone={!isActive ? "surface" : value === "black" ? "ink" : "marker"}
                    aria-pressed={isActive}
                    onClick={() => updateSettings({ [name]: value })}
                    className={`min-h-9! flex-auto rounded-lg! px-2! text-sm ${isActive ? "" : "shadow-none!"}`}
                  >
                    {text}
                  </NeoButton>
                );
              })}
            </div>
          </div>
        ))}
        <div className="rounded-lg border border-ink/25 bg-paper p-2">
          <p className="mb-1.5 text-sm">Aperçu sur vidéo</p>
          <div
            className={`flex min-h-28 justify-center rounded-md bg-linear-to-br from-[#8d9499] to-[#c3bcb0] p-2 ${settings.captionPosition === "bottom" ? "items-end" : "items-start"}`}
          >
            <p
              style={{ ...captionStyle(settings), fontSize: PREVIEW_SIZES[settings.captionSize] }}
              className="rounded-lg border-2 px-2.5 py-1 text-center font-display leading-snug font-semibold wrap-anywhere"
            >
              {lastCaption(session)?.text ?? "«\u00a0Nous allons maintenant voir...\u00a0»"}
            </p>
          </div>
        </div>
      </NeoCard>
    </div>
  );
}
