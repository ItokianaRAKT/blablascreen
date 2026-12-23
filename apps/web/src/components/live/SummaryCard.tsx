"use client";

import { Icon } from "../Icon";
import { NeoCard, NeoTitle, Tags } from "../neo";
import { useLive } from "./LiveProvider";

export function SummaryCard() {
  const { summary, summaryError, isSummaryOpen, setIsSummaryOpen } = useLive();
  return (
    <NeoCard
      tone="marker"
      className="shrink-0 group-has-[[data-sheet]]/app:hidden short:group-has-[textarea:focus]/app:hidden"
    >
      <button
        type="button"
        aria-expanded={isSummaryOpen}
        aria-controls="live-summary"
        onClick={() => setIsSummaryOpen(!isSummaryOpen)}
        className="flex min-h-11 w-full items-center justify-between gap-2 px-3.5 text-left"
      >
        <NeoTitle icon="sparkles">Résumé en direct</NeoTitle>
        <Icon name="chevron" className={`size-5 ${isSummaryOpen ? "rotate-180" : ""}`} />
      </button>
      <div
        id="live-summary"
        hidden={!isSummaryOpen}
        className="max-h-[26dvh] overflow-y-auto px-3.5 pb-3.5 text-[0.9375rem]"
      >
        {summary && (
          <>
            <ul className="list-disc space-y-0.5 pl-5">
              {summary.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
            <Tags words={summary.keywords} className="mt-2.5 font-medium" />
          </>
        )}
        {!summary && !summaryError && <p>Le résumé arrive après quelques phrases.</p>}
        {summaryError && <p className="text-sm">Résumé non mis à jour. {summaryError}</p>}
      </div>
    </NeoCard>
  );
}
