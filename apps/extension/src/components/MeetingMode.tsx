import { formatTime, toBubbles, type Bubble } from "@blablascreen/ai-core";
import { Icon, NeoCard, NeoTitle, Tags, typeset, useFollowEnd } from "@blablascreen/ui";
import { useState } from "react";
import type { StoredSession } from "../state";
import { togglePin } from "../store";

export function MeetingMode({
  session,
  pins,
  isCapturing,
}: {
  session: StoredSession | undefined;
  pins: string[];
  isCapturing: boolean;
}) {
  const bubbles = toBubbles(session?.segments ?? []);
  const pinned = bubbles.filter(({ id }) => pins.includes(id));
  const follow = useFollowEnd(session);

  const pinButton = ({ id }: Bubble) => {
    const isPinned = pins.includes(id);
    return (
      <button
        type="button"
        aria-label={isPinned ? "Détacher ce passage" : "Épingler ce passage"}
        aria-pressed={isPinned}
        onClick={() => togglePin(pins, id)}
        className="relative flex size-7 shrink-0 items-center justify-center rounded-lg border-2 border-transparent after:absolute after:-inset-1 hover:border-ink aria-pressed:border-ink aria-pressed:bg-marker"
      >
        <Icon name="pin" className="size-4 rotate-45" />
      </button>
    );
  };

  return (
    <>
      <SummaryCard summary={session?.summary ?? null} />
      {pinned.length > 0 && (
        <section
          aria-label="Passages épinglés"
          className="max-h-[22dvh] shrink-0 overflow-y-auto rounded-xl border-2 border-ink bg-surface"
        >
          <ul className="divide-y-2 divide-ink/15">
            {pinned.map((bubble) => (
              <li key={bubble.id} className="flex items-start gap-2 py-1.5 pr-1.5 pl-3 text-sm">
                <p className="flex-1 wrap-anywhere">
                  <span className="text-muted">{formatTime(bubble.startedAt)}</span>{" "}
                  {typeset(bubble.text)}
                </p>
                {pinButton(bubble)}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section
        aria-label="Transcription"
        // Lets the keyboard scroll it.
        tabIndex={0}
        {...follow}
        className="-mx-3.5 min-h-36 flex-1 space-y-3 overflow-y-auto px-3.5 pb-4 text-[0.9375rem] leading-snug -outline-offset-4"
      >
        {bubbles.length === 0 && (
          <p className="text-muted">
            {isCapturing
              ? "Les paroles s'afficheront ici, quelques secondes après avoir été dites."
              : "Ouvrez votre réunion, puis lancez la capture. Seul le son de l'onglet est écouté, pas votre micro."}
          </p>
        )}
        {bubbles.map((bubble) => (
          <div key={bubble.id}>
            <p className="mb-1 text-xs text-muted">
              <span className="font-semibold text-ink">Interlocuteur</span> ·{" "}
              {formatTime(bubble.startedAt)}
            </p>
            <div className="flex items-start gap-1.5">
              <p className="rounded-xl rounded-bl-none border-2 border-ink bg-surface px-3 py-2 wrap-anywhere shadow-neo">
                {typeset(bubble.text)}
              </p>
              {pinButton(bubble)}
            </div>
          </div>
        ))}
      </section>
    </>
  );
}

function SummaryCard({ summary }: { summary: StoredSession["summary"] }) {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <NeoCard tone="marker" className="shrink-0">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="summary"
        onClick={() => setIsOpen(!isOpen)}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 text-left"
      >
        <NeoTitle icon="sparkles">Résumé IA en direct</NeoTitle>
        <Icon name="chevron" className={`size-5 ${isOpen ? "rotate-180" : ""}`} />
      </button>
      <div
        id="summary"
        hidden={!isOpen}
        className="max-h-[28dvh] overflow-y-auto px-3 pb-3 text-sm leading-snug"
      >
        {summary ? (
          <>
            <ul className="list-disc space-y-1 pl-5">
              {summary.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
            <Tags words={summary.keywords} className="mt-2.5 font-medium" />
          </>
        ) : (
          <p>Le résumé arrive après quelques phrases.</p>
        )}
      </div>
    </NeoCard>
  );
}
