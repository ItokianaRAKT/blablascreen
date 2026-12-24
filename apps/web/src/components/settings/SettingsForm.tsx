"use client";

import { Icon, NeoButton, NeoCard, NeoTitle } from "@blablascreen/ui";
import type { CSSProperties } from "react";
import { updateSettings, useSettings } from "../../lib/settings";
import { useLive } from "../live/LiveProvider";
import { ApiKeys } from "./ApiKeys";
import { MalagasyVoice } from "./MalagasyVoice";

const SIZES = ["M", "L", "XL"] as const;
const RATE = { min: 0.5, max: 1.5 };

export function SettingsForm() {
  const { textSize, speechRate, language } = useSettings();
  const { state, error, speak, stop } = useLive().speech;
  const filled = ((speechRate - RATE.min) / (RATE.max - RATE.min)) * 100;
  return (
    <>
      <NeoCard className="space-y-3 p-3.5">
        <NeoTitle icon="screen">Affichage & lisibilité</NeoTitle>
        <div
          role="group"
          aria-labelledby="text-size"
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <span id="text-size" className="text-[0.9375rem]">
            Taille du texte de l'app
          </span>
          <span className="flex gap-2">
            {SIZES.map((size) => (
              <NeoButton
                key={size}
                tone={textSize === size ? "marker" : "surface"}
                aria-pressed={textSize === size}
                onClick={() => updateSettings({ textSize: size })}
                className="min-h-10! min-w-10 px-2.5!"
              >
                {size}
              </NeoButton>
            ))}
          </span>
        </div>
      </NeoCard>

      <NeoCard className="space-y-2 p-3.5">
        <NeoTitle icon="volume">Voix & hors-ligne</NeoTitle>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <label className="min-w-36 flex-1 text-[0.9375rem]">
            <span className="flex justify-between">
              Vitesse de lecture <span>{speechRate.toFixed(1)}x</span>
            </span>
            <input
              type="range"
              {...RATE}
              step={0.1}
              value={speechRate}
              onChange={(event) => updateSettings({ speechRate: Number(event.target.value) })}
              style={{ "--filled": `${filled}%` } as CSSProperties}
            />
          </label>
          <NeoButton
            className="text-[0.9375rem] whitespace-nowrap"
            onClick={() =>
              state === "idle"
                ? speak(
                    language === "fr" ? "Bonjour, voici ma voix." : "Salama tompoko, ity ny feoko.",
                    language,
                  )
                : stop()
            }
          >
            <Icon name={state === "idle" ? "volume" : "stop"} />
            {state === "idle" ? "Tester la voix" : "Arrêter"}
          </NeoButton>
        </div>
        <p role="status" className="text-sm font-semibold empty:hidden">
          {error}
        </p>
        <hr className="border-ink/15" />
        {/* Speaking Malagasy also downloads the voice. */}
        <MalagasyVoice key={state === "speaking" ? "speaking" : "quiet"} />
      </NeoCard>

      <ApiKeys />

      <NeoCard tone="marker" className="space-y-1.5 p-3.5">
        <NeoTitle icon="shield">Confidentialité & sécurité</NeoTitle>
        <p className="text-[0.8125rem] leading-snug pl-7">
          Vos clés restent dans ce navigateur, comme vos sessions et vos phrases si vous n'avez pas
          de compte. Avec un compte, sessions et phrases sont aussi enregistrées sur notre serveur,
          sans chiffrement de bout en bout. L'audio et le texte à traiter passent par notre serveur
          vers Groq et Google Gemini, dont les offres gratuites peuvent conserver ou réutiliser ces
          données. En français, le navigateur peut aussi envoyer l'audio à son propre service vocal.
          Prévenez les personnes écoutées et évitez les sujets confidentiels.
        </p>
      </NeoCard>

      <p className="text-xs text-muted">
        Voix malgache : mg-voca, entraînée sur Afrivoice Malagasy de Digital Umuganda (CC BY 4.0,
        modifié), d'après tiny-voca (Apache-2.0).
      </p>
    </>
  );
}
