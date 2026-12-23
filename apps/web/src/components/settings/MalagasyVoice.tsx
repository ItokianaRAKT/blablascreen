"use client";

import { useEffect, useState } from "react";
import { cacheVoice, isVoiceCached } from "../../lib/speech";
import { Icon } from "../Icon";
import { NeoButton } from "../neo";

const LABELS = { missing: "Télécharger", loading: "Téléchargement…", failed: "Réessayer" };

export function MalagasyVoice() {
  const [state, setState] = useState<"unknown" | "cached" | keyof typeof LABELS>("unknown");

  useEffect(() => {
    isVoiceCached().then(
      (isCached) => setState(isCached ? "cached" : "missing"),
      () => setState("missing"),
    );
  }, []);

  function download() {
    setState("loading");
    cacheVoice().then(
      () => setState("cached"),
      () => setState("failed"),
    );
  }

  return (
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 text-sm">
      <span>Voix Malgache (ONNX 21 Mo)</span>
      <span role="status" className="empty:hidden">
        {state === "cached" && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/30 bg-lime px-2.5 py-0.5 text-sm">
            <Icon name="check" className="size-4" />
            En cache
          </span>
        )}
      </span>
      {state !== "cached" && state !== "unknown" && (
        <NeoButton
          disabled={state === "loading"}
          onClick={download}
          className="min-h-9! gap-1.5! px-2.5! text-[0.8125rem]"
        >
          <Icon name="download" className="size-4.5" />
          {LABELS[state]}
        </NeoButton>
      )}
    </div>
  );
}
