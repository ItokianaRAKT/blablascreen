"use client";

import { useEffect, useState } from "react";
import { formatDate, LANGUAGE_LABELS, matches, splitMatches, toFile } from "../lib/session-text";
import { deleteSession, listSessions, type Session } from "../lib/storage";
import { NeoBadge, NeoButton, NeoCard } from "./neo";
import { Papicon } from "./Papicon";

function download(session: Session, format: "md" | "txt") {
  const url = URL.createObjectURL(new Blob([toFile(session, format)], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `blablascreen-${new Date(session.createdAt).toISOString().slice(0, 10)}.${format}`;
  link.click();
  URL.revokeObjectURL(url);
}

function Highlight({ text, query }: { text: string; query: string }) {
  return splitMatches(text, query).map((piece, index) =>
    index % 2 ? (
      <mark key={index} className="rounded-sm bg-marker text-charcoal">
        {piece}
      </mark>
    ) : (
      piece
    ),
  );
}

export function SessionList() {
  const [sessions, setSessions] = useState<Session[]>();
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    listSessions().then(setSessions, () =>
      setError("Impossible de lire les séances enregistrées."),
    );
  }, []);

  async function remove(session: Session) {
    if (!confirm(`Supprimer la séance du ${formatDate(session.createdAt)} ?`)) return;
    try {
      await deleteSession(session.id);
      setSessions((list) => list?.filter(({ id }) => id !== session.id));
    } catch {
      setError("La séance n'a pas pu être supprimée.");
    }
  }

  const query = search.trim();
  const found = sessions?.filter(({ transcript, keywords, bullets }) =>
    [transcript, ...keywords, ...bullets].some((text) => matches(text, query)),
  );

  return (
    <>
      <div className="relative">
        <Papicon name="search" className="absolute top-3.5 left-3.5 size-5" />
        <input
          type="search"
          aria-label="Rechercher dans les séances"
          placeholder="Rechercher un mot…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="min-h-12 w-full rounded-xl border-2 border-ink bg-surface pr-3 pl-11 text-lg placeholder:text-ink/65"
        />
      </div>
      {error && (
        <p role="alert" className="font-semibold">
          {error}
        </p>
      )}
      {sessions?.length === 0 && (
        <p>Aucune séance. Dans Live, écoutez puis touchez le bouton d'enregistrement.</p>
      )}
      {sessions && sessions.length > 0 && found?.length === 0 && <p>Aucun résultat.</p>}
      {found?.map((session) => (
        <NeoCard key={session.id} className="p-0!">
          <details className="group">
            <summary className="relative cursor-pointer list-none space-y-2 rounded-2xl p-4 pr-12 [&::-webkit-details-marker]:hidden">
              <Papicon
                name="chevron-down"
                className="absolute top-4 right-4 size-5 group-open:rotate-180"
              />
              <h2 className="inline text-lg font-bold">{formatDate(session.createdAt)}</h2>
              <span className="flex flex-wrap items-center gap-2">
                <NeoBadge>{LANGUAGE_LABELS[session.language]}</NeoBadge>
                {session.keywords.map((keyword) => (
                  <NeoBadge key={keyword} tone="marker">
                    #{keyword}
                  </NeoBadge>
                ))}
              </span>
            </summary>
            <div className="space-y-4 border-t-2 border-ink p-4">
              {session.bullets.length > 0 && (
                <ul className="list-disc space-y-1 pl-5 font-semibold">
                  {session.bullets.map((bullet) => (
                    <li key={bullet}>
                      <Highlight text={bullet} query={query} />
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-lg wrap-anywhere whitespace-pre-line">
                <Highlight text={session.transcript} query={query} />
              </p>
              <div className="flex flex-wrap gap-2 text-sm">
                <NeoButton
                  aria-label="Exporter en .md"
                  onClick={() => download(session, "md")}
                  className="flex items-center gap-1.5"
                >
                  <Papicon name="download" className="size-4.5" />
                  .md
                </NeoButton>
                <NeoButton
                  aria-label="Exporter en .txt"
                  onClick={() => download(session, "txt")}
                  className="flex items-center gap-1.5"
                >
                  <Papicon name="download" className="size-4.5" />
                  .txt
                </NeoButton>
                <NeoButton
                  className="ml-auto flex items-center gap-1.5"
                  onClick={() => remove(session)}
                >
                  <Papicon name="trash" className="size-4.5" />
                  Supprimer
                </NeoButton>
              </div>
            </div>
          </details>
        </NeoCard>
      ))}
    </>
  );
}
