"use client";

import { useEffect, useState } from "react";
import { formatDate, LANGUAGE_LABELS, matches, splitMatches, toFile } from "../lib/session-text";
import { deleteSession, listSessions, type Session } from "../lib/storage";
import { NeoBadge, NeoButton, NeoCard } from "./neo";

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
      <input
        type="search"
        aria-label="Rechercher dans les séances"
        placeholder="Rechercher un mot…"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="min-h-12 w-full rounded-xl border-2 border-ink bg-surface px-3 text-lg placeholder:text-ink/65"
      />
      {error && (
        <p role="alert" className="font-semibold">
          {error}
        </p>
      )}
      {sessions?.length === 0 && (
        <p>Aucune séance. Dans Direct, écoutez puis touchez « Enregistrer la séance ».</p>
      )}
      {sessions && sessions.length > 0 && found?.length === 0 && <p>Aucun résultat.</p>}
      {found?.map((session) => (
        <NeoCard key={session.id} className="p-0!">
          <details>
            <summary className="cursor-pointer space-y-2 rounded-2xl p-4">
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
                <NeoButton onClick={() => download(session, "md")}>Exporter .md</NeoButton>
                <NeoButton onClick={() => download(session, "txt")}>Exporter .txt</NeoButton>
                <NeoButton className="ml-auto" onClick={() => remove(session)}>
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
