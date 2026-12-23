"use client";

import Link from "next/link";
import { useState } from "react";
import { countMatches, describe, speakerLabel, titleOf, toPlainText } from "../../lib/session-text";
import type { Session } from "../../lib/storage";
import { typeset } from "../../lib/typography";
import { Icon } from "../Icon";
import { ClearButton, NeoButton, NeoCard, NeoTitle } from "../neo";
import { ExportButton, Highlight } from "./shared";

const COPY_LABELS = { idle: "Copier le texte", done: "Texte copié", failed: "Copie impossible" };

export function SessionDetail({ session, onDelete }: { session: Session; onDelete: () => void }) {
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState<keyof typeof COPY_LABELS>("idle");
  const { bullets, messages } = session;

  const query = search.trim();
  const count = countMatches([...bullets, ...messages.map(({ text }) => text)], query);

  return (
    <article className="flex h-full flex-col">
      <header className="flex shrink-0 items-center gap-2.5 border-b-2 border-ink px-4 py-3">
        <Link
          href="/sessions"
          aria-label="Retour aux sessions"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-surface shadow-neo active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
        >
          <Icon name="back" />
        </Link>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[0.9375rem] font-semibold">{titleOf(session)}</h2>
          <p className="text-xs text-muted">{describe(session)}</p>
        </div>
        <ExportButton
          session={session}
          className="min-h-10! shrink-0 gap-1.5! px-2! text-[0.8125rem]"
        />
      </header>

      <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-4">
        <NeoCard className="px-3.5 pt-2.5 pb-1.5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink">
          <label htmlFor="transcript-search" className="text-[0.8125rem] text-muted">
            Chercher dans la transcription...
          </label>
          <div className="flex min-h-9 items-center gap-2.5">
            <Icon name="search" className="size-5 text-muted" />
            <input
              id="transcript-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="min-w-0 flex-1 bg-transparent outline-none"
            />
            <span role="status" className="shrink-0">
              {query && (
                <span className="rounded-lg border border-ink/20 bg-paper px-2 py-0.5 text-[0.8125rem]">
                  {count} {count > 1 ? "résultats" : "résultat"}
                </span>
              )}
            </span>
            {search && <ClearButton onClick={() => setSearch("")} />}
          </div>
        </NeoCard>

        {bullets.length > 0 && (
          <NeoCard tone="marker" className="space-y-2 p-3.5">
            <NeoTitle icon="sparkles">Résumé IA</NeoTitle>
            <ul className="list-disc space-y-1 pl-5 text-[0.9375rem]">
              {bullets.map((bullet) => (
                <li key={bullet}>
                  {/* Yellow would not show on yellow. */}
                  <Highlight text={bullet} query={query} className="bg-white/75" />
                </li>
              ))}
            </ul>
          </NeoCard>
        )}

        {messages.map((message, index) => {
          const isMine = message.speaker === "me";
          return (
            <div
              key={index}
              className={`w-fit max-w-[90%] rounded-xl border-2 px-3 py-2.5 leading-snug ${isMine ? "ml-auto border-crimson bg-surface shadow-reply" : "border-ink bg-surface shadow-neo"}`}
            >
              <p className={`mb-1 text-[0.8125rem] text-muted ${isMine ? "text-right" : ""}`}>
                {speakerLabel(message)}
              </p>
              <p className="text-[0.9375rem] wrap-anywhere">
                <Highlight
                  text={typeset(isMine ? `« ${message.text} »` : message.text)}
                  query={query}
                />
              </p>
            </div>
          );
        })}
      </div>

      <footer className="flex shrink-0 gap-2.5 border-t-2 border-ink px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <NeoButton
          className="flex-1"
          onClick={() =>
            navigator.clipboard.writeText(toPlainText(session)).then(
              () => setCopied("done"),
              () => setCopied("failed"),
            )
          }
        >
          <Icon name={copied === "done" ? "check" : "copy"} />
          <span aria-live="polite">{COPY_LABELS[copied]}</span>
        </NeoButton>
        <NeoButton tone="crimson" aria-label="Supprimer la session" onClick={onDelete}>
          <Icon name="trash" />
        </NeoButton>
      </footer>
    </article>
  );
}
