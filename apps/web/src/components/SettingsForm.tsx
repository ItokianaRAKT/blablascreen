"use client";

import { updateSettings, useSettings } from "../lib/settings";
import { LanguageToggle } from "./LanguageToggle";
import { useLive } from "./live/LiveProvider";
import { NeoButton, NeoCard } from "./neo";
import { Papicon } from "./Papicon";

const SIZES = ["M", "L", "XL"] as const;

const KEYS = [
  { name: "groqKey", label: "Clé Groq", url: "https://console.groq.com/keys" },
  { name: "geminiKey", label: "Clé Google Gemini", url: "https://aistudio.google.com/apikey" },
] as const;

export function SettingsForm() {
  const settings = useSettings();
  const { state, error, speak, stop } = useLive().speech;
  const isDark = settings.theme === "dark";
  return (
    <>
      <NeoCard className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Langue</h2>
          <p className="text-sm">Sous-titres, phrases proposées et voix.</p>
        </div>
        <LanguageToggle />
      </NeoCard>

      <NeoCard className="space-y-5">
        <h2 className="text-xl font-bold">Lecture</h2>
        <fieldset>
          <legend className="font-display font-bold">Taille des sous-titres</legend>
          <div className="mt-2 flex gap-2">
            {SIZES.map((size) => (
              <NeoButton
                key={size}
                tone={settings.captionSize === size ? "marker" : "surface"}
                aria-pressed={settings.captionSize === size}
                onClick={() => updateSettings({ captionSize: size })}
                className="flex-1"
              >
                {size}
              </NeoButton>
            ))}
          </div>
        </fieldset>
        <div className="flex items-center justify-between gap-3">
          <span id="dark-label" className="font-display font-bold">
            Mode sombre à fort contraste
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            aria-labelledby="dark-label"
            onClick={() => updateSettings({ theme: isDark ? "light" : "dark" })}
            className="group h-11 w-18 shrink-0 cursor-pointer rounded-full border-2 border-ink bg-paper p-1 shadow-neo aria-checked:bg-marker"
          >
            <span className="block size-8 rounded-full bg-ink transition-transform group-aria-checked:translate-x-7 group-aria-checked:bg-charcoal motion-reduce:transition-none" />
          </button>
        </div>
      </NeoCard>

      <NeoCard className="space-y-3">
        <h2 className="text-xl font-bold">Voix</h2>
        <label className="block font-bold">
          Vitesse : {settings.speechRate.toLocaleString("fr-FR")}×
          <input
            type="range"
            min={0.5}
            max={1.5}
            step={0.1}
            value={settings.speechRate}
            onChange={(event) => updateSettings({ speechRate: Number(event.target.value) })}
            className="mt-2 block h-8 w-full accent-crimson"
          />
        </label>
        <NeoButton
          className="flex items-center gap-2"
          onClick={() =>
            state === "idle"
              ? speak(
                  settings.language === "fr"
                    ? "Bonjour, voici ma voix."
                    : "Salama tompoko, ity ny feoko.",
                  settings.language,
                )
              : stop()
          }
        >
          <Papicon name={state === "idle" ? "volume" : "stop"} className="size-5" />
          {state === "idle" ? "Essayer la voix" : "Arrêter"}
        </NeoButton>
        <p role="status" className="text-sm font-semibold empty:hidden">
          {error ||
            (state === "loading" && settings.language === "mg"
              ? "Chargement de la voix malgache…"
              : "")}
        </p>
        <p className="text-sm">
          Voix malgache : mg-voca, entraînée sur le corpus Afrivoice Malagasy de Digital Umuganda
          (CC BY 4.0, modifié), d'après tiny-voca (Apache-2.0).
        </p>
      </NeoCard>

      <NeoCard className="space-y-3">
        <h2 className="text-xl font-bold">Vos clés gratuites (facultatif)</h2>
        <p>
          Avec vos propres clés, vous ne partagez plus le quota du serveur. Elles restent dans ce
          navigateur et passent par notre serveur, qui ne les garde pas.
        </p>
        {KEYS.map(({ name, label, url }) => (
          <div key={name} className="space-y-1">
            <label htmlFor={name} className="font-bold">
              {label}
            </label>
            <input
              id={name}
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={settings[name]}
              onChange={(event) => updateSettings({ [name]: event.target.value.trim() })}
              className="min-h-12 w-full rounded-xl border-2 border-ink bg-surface px-3 text-lg"
            />
            <a href={url} target="_blank" rel="noreferrer" className="text-sm underline">
              Obtenir une clé
            </a>
          </div>
        ))}
      </NeoCard>

      <NeoCard tone="marker" className="space-y-2">
        <h2 className="text-xl font-bold">Confidentialité</h2>
        <p>
          Pour transcrire, résumer et proposer des phrases, l'audio et le texte sont envoyés à Groq
          et à Google Gemini. Avec leurs offres gratuites, ces services peuvent conserver ces
          données ; Google peut les utiliser pour améliorer ses produits et les faire relire par des
          personnes.
        </p>
        <p>
          En français, le navigateur peut aussi envoyer l'audio à son propre service de
          reconnaissance vocale (Google pour Chrome).
        </p>
        <p className="font-bold">
          Prévenez les personnes que vous écoutez, et évitez les échanges confidentiels ou médicaux.
        </p>
        <p>Vos séances, phrases et réglages restent dans ce navigateur.</p>
      </NeoCard>
    </>
  );
}
