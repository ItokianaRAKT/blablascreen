import { createClient, formatDate } from "@blablascreen/ai-core";
import { Icon, NeoButton, NeoCard, NeoTitle } from "@blablascreen/ui";
import { useState } from "react";
import { exportSession } from "../export";
import { askForServer, readServerUrl } from "../server-url";
import type { Settings, StoredSession } from "../state";
import { deleteSession, updateSettings } from "../store";

const FIELDS = [
  { name: "serverUrl", label: "Adresse du serveur", type: "url", placeholder: "https://…" },
  { name: "groqKey", label: "Clé Groq (optionnel)", type: "password", placeholder: "Aucune clé" },
  {
    name: "geminiKey",
    label: "Clé Google Gemini (optionnel)",
    type: "password",
    placeholder: "Aucune clé",
  },
] as const;

export function SettingsView({
  settings,
  sessions,
  activeId,
  onClose,
}: {
  settings: Settings;
  sessions: StoredSession[];
  /** The session being captured, which cannot be deleted. */
  activeId: string | undefined;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Partial<Settings>>({});
  const [state, setState] = useState<"idle" | "saved" | "invalid">("idle");

  async function save() {
    let serverUrl: string;
    try {
      serverUrl = readServerUrl(draft.serverUrl ?? settings.serverUrl);
    } catch {
      return setState("invalid");
    }
    if (serverUrl !== settings.serverUrl) await askForServer(serverUrl);
    // The token must not go to another server.
    const isOther = serverUrl !== settings.serverUrl;
    const account = isOther ? { accountToken: "", accountEmail: "" } : {};
    await updateSettings({ ...draft, serverUrl, ...account });
    setDraft({});
    setState("saved");
  }

  return (
    <div className="-mx-3.5 min-h-0 flex-1 space-y-3.5 overflow-y-auto px-3.5 pb-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Fermer les réglages"
          onClick={onClose}
          className="flex size-9 items-center justify-center"
        >
          <Icon name="back" />
        </button>
        <h2 className="text-lg font-semibold">Réglages</h2>
      </div>

      <NeoCard className="p-3">
        <form
          noValidate
          className="space-y-3 text-sm"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <NeoTitle icon="key">Serveur et clés</NeoTitle>
          {FIELDS.map(({ name, label, type, placeholder }) => (
            <label key={name} className="block">
              {label}
              <input
                type={type}
                autoComplete="off"
                spellCheck={false}
                placeholder={placeholder}
                value={draft[name] ?? settings[name]}
                aria-invalid={name === "serverUrl" && state === "invalid"}
                onChange={(event) => {
                  setDraft({ ...draft, [name]: event.target.value.trim() });
                  setState("idle");
                }}
                className="mt-1 block min-h-10 w-full rounded-lg border-2 border-ink bg-surface px-3 placeholder:text-muted"
              />
            </label>
          ))}
          <p role="alert" className="font-semibold empty:hidden">
            {state === "invalid" &&
              "Adresse refusée : elle doit commencer par https://, ou par http://localhost."}
          </p>
          <NeoButton
            type="submit"
            tone={state === "saved" ? "marker" : "surface"}
            className="w-full"
          >
            <Icon name={state === "saved" ? "check" : "save"} />
            <span aria-live="polite">{state === "saved" ? "Sauvegardé" : "Sauvegarder"}</span>
          </NeoButton>
        </form>
      </NeoCard>

      <AccountCard settings={settings} />

      <NeoCard className="p-3">
        <NeoTitle icon="book">Sessions de ce navigateur</NeoTitle>
        {sessions.length === 0 && <p className="mt-2 text-sm">Aucune session.</p>}
        <ul className="divide-y-2 divide-ink/15">
          {sessions.map((session) => (
            <SavedSession key={session.id} session={session} isActive={session.id === activeId} />
          ))}
        </ul>
      </NeoCard>

      <NeoCard tone="marker" className="space-y-1.5 p-3">
        <NeoTitle icon="shield">Confidentialité</NeoTitle>
        <p className="text-[0.8125rem] leading-snug">
          Vos clés restent dans ce navigateur, comme vos sessions si l'extension n'est pas reliée à
          un compte. Le son de l'onglet et le texte passent par le serveur ci-dessus vers Groq et
          Google Gemini, dont les offres gratuites peuvent conserver ou réutiliser ces données.
          Prévenez les participants et évitez les sujets confidentiels.
        </p>
      </NeoCard>
    </div>
  );
}

function AccountCard({ settings }: { settings: Settings }) {
  const [code, setCode] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  async function link() {
    setIsBusy(true);
    setError("");
    try {
      const { token, email } = await createClient(() => settings).linkAccount(code);
      await updateSettings({ accountToken: token, accountEmail: email });
      setCode("");
    } catch {
      setError("Code refusé ou trop ancien, ou serveur injoignable. Demandez un nouveau code.");
    }
    setIsBusy(false);
  }

  return (
    <NeoCard className="space-y-2.5 p-3 text-sm">
      <NeoTitle icon="user">Compte (optionnel)</NeoTitle>
      {settings.accountToken ? (
        <>
          <p className="wrap-anywhere">
            Reliée à <strong>{settings.accountEmail}</strong>. Vos sessions terminées sont copiées
            dans votre compte. Les supprimer ici ne les retire pas du compte.
          </p>
          <NeoButton
            className="w-full"
            onClick={() => void updateSettings({ accountToken: "", accountEmail: "" })}
          >
            Délier l'extension
          </NeoButton>
        </>
      ) : (
        <form
          className="space-y-2.5"
          onSubmit={(event) => {
            event.preventDefault();
            void link();
          }}
        >
          <p>
            La capture fonctionne sans compte. Pour enregistrer vos sessions dans votre compte,
            connectez-vous dans les réglages de l'application web et touchez « Relier l'extension ».
          </p>
          <label className="block">
            Code
            <input
              required
              autoComplete="off"
              spellCheck={false}
              value={code}
              onChange={(event) => setCode(event.target.value.trim())}
              className="mt-1 block min-h-10 w-full rounded-lg border-2 border-ink bg-surface px-3 font-mono"
            />
          </label>
          <p role="alert" className="font-semibold empty:hidden">
            {error}
          </p>
          <NeoButton type="submit" disabled={isBusy} className="w-full">
            Relier
          </NeoButton>
        </form>
      )}
    </NeoCard>
  );
}

function SavedSession({ session, isActive }: { session: StoredSession; isActive: boolean }) {
  const [isSure, setIsSure] = useState(false);
  const button = "min-h-9! rounded-lg! px-2! text-xs shadow-none!";
  return (
    <li className="space-y-1.5 py-2.5 text-sm">
      <p className="truncate font-semibold">{session.title || "Onglet sans titre"}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-auto text-xs text-muted">{formatDate(session.createdAt)}</span>
        <NeoButton className={button} onClick={() => exportSession(session, "md")}>
          .MD
        </NeoButton>
        <NeoButton className={button} onClick={() => exportSession(session, "srt")}>
          .SRT
        </NeoButton>
        <NeoButton
          tone={isSure ? "crimson" : "surface"}
          aria-label={isSure ? undefined : "Supprimer la session"}
          disabled={isActive}
          className={button}
          onBlur={() => setIsSure(false)}
          onClick={() => (isSure ? void deleteSession(session.id) : setIsSure(true))}
        >
          {isSure ? "Supprimer ?" : <Icon name="trash" className="size-4" />}
        </NeoButton>
      </div>
    </li>
  );
}
