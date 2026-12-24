"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { formatDate, type Session, titleOf } from "@blablascreen/ai-core";
import { deleteSession, listSessions, onSaved } from "../../lib/storage";
import { sync } from "../../lib/sync";
import { useLive } from "../live/LiveProvider";
import { SignInPrompt } from "../SignInPrompt";
import { SessionDetail } from "./SessionDetail";
import { SessionList } from "./SessionList";

export function SessionsScreen() {
  const { canSave } = useLive();
  if (canSave) return <SavedSessions />;
  if (canSave === undefined) return <p className="p-4 text-muted">Chargement…</p>;
  return (
    <div className="p-4">
      <SignInPrompt next="/sessions">
        Connecte-toi pour enregistrer et retrouver tes sessions
      </SignInPrompt>
    </div>
  );
}

/** The list, or the session named in the address, so that the "back" gesture works. */
function SavedSessions() {
  const id = useSearchParams().get("id");
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>();
  const [error, setError] = useState("");

  useEffect(() => {
    const load = () =>
      listSessions().then(setSessions, () =>
        setError("Impossible de lire les sessions enregistrées."),
      );
    void load();
    void sync();
    return onSaved((source) => source === "sync" && void load());
  }, []);

  async function remove(session: Session) {
    const name = `${titleOf(session)} (${formatDate(session.createdAt)})`;
    if (!confirm(`Supprimer « ${name} » ?`)) return;
    try {
      await deleteSession(session.id);
      setSessions((list) => list?.filter((other) => other.id !== session.id));
      router.replace("/sessions");
    } catch {
      setError("La session n'a pas pu être supprimée.");
    }
  }

  const message = error && (
    <p role="alert" className="p-4 font-semibold">
      {error}
    </p>
  );
  if (!sessions) return message;
  const session = sessions.find((other) => other.id === id);
  return (
    <>
      {message}
      {session ? (
        <SessionDetail key={session.id} session={session} onDelete={() => remove(session)} />
      ) : (
        <SessionList sessions={sessions} />
      )}
    </>
  );
}
