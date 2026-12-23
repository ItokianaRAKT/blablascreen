"use client";

import { NeoCard } from "../neo";
import { Papicon } from "../Papicon";
import { useLive } from "./LiveProvider";

export function SummaryCard() {
  const { summary, summaryError, isSummaryOpen, setIsSummaryOpen } = useLive();
  return (
    <NeoCard tone="marker" className="shrink-0 p-0! short:group-has-[textarea:focus]/app:hidden">
      <button
        type="button"
        aria-expanded={isSummaryOpen}
        aria-controls="live-summary"
        onClick={() => setIsSummaryOpen(!isSummaryOpen)}
        className="flex min-h-11 w-full cursor-pointer items-center gap-2 px-4 text-left font-bold"
      >
        <Papicon name="sparkles" className="size-5" />
        Résumé en direct
        {summary?.detectedPace === "fast" && (
          <span className="rounded-full bg-charcoal px-2 py-0.5 text-xs text-marker">
            Débit rapide
          </span>
        )}
        <Papicon
          name="chevron-down"
          className={`ml-auto size-5 ${isSummaryOpen ? "rotate-180" : ""}`}
        />
      </button>
      <div
        id="live-summary"
        hidden={!isSummaryOpen}
        className="max-h-[30dvh] overflow-y-auto border-t-2 border-charcoal px-4 py-3"
      >
        {summary && (
          <>
            <ul className="list-disc space-y-1 pl-5 text-lg leading-snug font-semibold">
              {summary.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
            <p className="mt-2 flex flex-wrap gap-x-3 font-display font-bold">
              {summary.keywords.map((keyword) => (
                <span key={keyword}>#{keyword}</span>
              ))}
            </p>
          </>
        )}
        {!summary && !summaryError && <p>Le résumé arrive après quelques phrases.</p>}
        {summaryError && <p className="text-sm">Résumé non mis à jour. {summaryError}</p>}
      </div>
    </NeoCard>
  );
}
