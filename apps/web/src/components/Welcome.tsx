"use client";

import { Icon, NeoButton } from "@blablascreen/ui";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { readEntry } from "../lib/access";
import { useIsOnline } from "../lib/online";
import { updateSettings, useSettings } from "../lib/settings";
import { useLive } from "./live/LiveProvider";

/** Asks new visitors, in place of Live, to sign in, create an account or go on without one. */
export function Welcome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isOnline = useIsOnline();
  const { isGuest } = useSettings();
  const { canSave, isListening, transcript } = useLive();
  const entry = readEntry({ canSave, isGuest, hasConversation: isListening || transcript !== "" });
  // The other tabs stay open: signing in happens in the settings.
  if (pathname !== "/" || entry === "app") return children;

  return (
    <main className="flex h-full flex-col overflow-y-auto px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="my-auto space-y-8">
        <div className="space-y-3 text-center">
          <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-ink text-white">
            <Icon name="message" className="size-8" />
          </span>
          <h1 className="font-display text-3xl font-semibold tracking-tight">BlaBlaScreen</h1>
          <p>Sous-titres et prise de parole pour les personnes sourdes et malentendantes</p>
        </div>
        {entry === "loading" ? (
          <p role="status" className="text-center text-sm text-muted">
            Chargement…
          </p>
        ) : (
          <div className="space-y-3">
            <NeoButton
              tone="crimson"
              disabled={!isOnline}
              onClick={() => router.push("/settings?next=/")}
              className="w-full"
            >
              Se connecter
            </NeoButton>
            <NeoButton
              disabled={!isOnline}
              onClick={() => router.push("/settings?next=/&new=1")}
              className="w-full"
            >
              Créer un compte
            </NeoButton>
            <button
              type="button"
              onClick={() => updateSettings({ isGuest: true })}
              className="min-h-11 w-full font-semibold underline"
            >
              Continuer sans compte
            </button>
            <p className="text-center text-sm text-muted">
              {isOnline
                ? "Un compte sert à enregistrer vos sessions et vos phrases. Vous pourrez en créer un plus tard dans les Réglages."
                : "Hors-ligne : la connexion à un compte demande Internet."}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
