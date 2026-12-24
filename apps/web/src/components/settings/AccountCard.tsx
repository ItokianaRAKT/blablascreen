"use client";

import { Icon, NeoButton, NeoCard, NeoTitle } from "@blablascreen/ui";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ComponentProps } from "react";
import { call } from "../../lib/api";
import { authClient } from "../../lib/auth-client";
import { release } from "../../lib/held";
import { forgetAccount, startSync, sync } from "../../lib/sync";
import { readNext } from "../../lib/tabs";
import type { SignInMethods } from "../../server/auth";
import { useLive } from "../live/LiveProvider";

const MIN_PASSWORD_LENGTH = 8;

const ERRORS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou mot de passe incorrect.",
  INVALID_EMAIL: "Cette adresse e-mail n'est pas valide.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Un compte existe déjà avec cet e-mail. Connectez-vous.",
  PASSWORD_TOO_SHORT: `Le mot de passe doit avoir au moins ${MIN_PASSWORD_LENGTH} caractères.`,
  PASSWORD_TOO_LONG: "Le mot de passe est trop long.",
  account_not_linked:
    "Un compte avec mot de passe existe déjà pour cet e-mail. Connectez-vous avec ce mot de passe.",
};

function explainAuth({ code, status }: { code?: string; status?: number }) {
  if (status === 429) return "Trop d'essais. Attendez un peu avant de recommencer.";
  return ERRORS[code ?? ""] ?? "La connexion a échoué. Réessayez.";
}

/** Signing in is optional: only saving needs it. */
export function AccountCard({ methods }: { methods: SignInMethods }) {
  return (
    <NeoCard className="space-y-3 p-3.5">
      <NeoTitle icon="user">Compte (optionnel)</NeoTitle>
      {methods.password ? (
        <Account hasGoogle={methods.google} />
      ) : (
        <p className="text-sm">
          Mode invité : ce serveur ne propose pas de compte. Tout reste dans ce navigateur.
        </p>
      )}
    </NeoCard>
  );
}

function Account({ hasGoogle }: { hasGoogle: boolean }) {
  const { data, isPending } = authClient.useSession();
  if (data) return <Profile key={data.user.id} {...data.user} />;
  // Not while it loads, or the form would flash before a signed-in user.
  if (isPending) return <p className="text-sm text-muted">Chargement…</p>;
  return <SignIn hasGoogle={hasGoogle} />;
}

const SYNC_LABELS = {
  busy: "Synchronisation…",
  done: "Sessions et phrases synchronisées.",
  failed: "Synchronisation impossible pour le moment. Rien n'est perdu : elle reprendra plus tard.",
};

function Profile({ id, name, email }: { id: string; name: string; email: string }) {
  const [state, setState] = useState<keyof typeof SYNC_LABELS>("busy");
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [code, setCode] = useState("");
  const router = useRouter();
  const next = readNext(useSearchParams());

  // The user came here only to sign in.
  useEffect(() => {
    if (next) router.replace(next);
  }, [next, router]);

  useEffect(() => {
    void startSync(id).then((isDone) => setState(isDone ? "done" : "failed"));
  }, [id]);

  async function signOut() {
    setIsBusy(true);
    setError("");
    // First, because what is not in the account stays here.
    await sync();
    const { error } = await authClient.signOut();
    if (error) setError("La déconnexion a échoué. Vérifiez votre connexion à Internet.");
    else await forgetAccount(id);
    setIsBusy(false);
  }

  async function deleteAccount() {
    const isSure = confirm(
      "Supprimer définitivement votre compte ? Vos sessions et phrases seront effacées du serveur et de ce navigateur. Exportez d'abord celles que vous voulez garder.",
    );
    if (!isSure) return;
    setIsBusy(true);
    setError("");
    // First, because a sync still running could write here what was just erased.
    await sync();
    try {
      await call("DELETE", "user/account");
      await forgetAccount(id);
      // Only to forget the cookie, and show that nobody is signed in.
      await authClient.signOut();
    } catch {
      setError("La suppression a échoué. Vérifiez votre connexion à Internet et réessayez.");
    }
    setIsBusy(false);
  }

  async function showCode() {
    setError("");
    const { data, error } = await authClient.oneTimeToken.generate();
    if (error) setError("Le code n'a pas pu être créé. Réessayez.");
    else setCode(data.token);
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-marker">
          <Icon name="user" />
        </span>
        <p className="min-w-32 flex-1 text-sm leading-snug wrap-anywhere">
          <strong className="block text-[0.9375rem]">{name}</strong>
          {email}
        </p>
      </div>
      <p role="status" className="text-sm">
        {SYNC_LABELS[state]}
      </p>
      {code && (
        <div className="text-sm">
          <label htmlFor="link-code">
            Collez ce code dans les réglages de l'extension. Il sert une fois, pendant 10 minutes.
          </label>
          <input
            id="link-code"
            readOnly
            value={code}
            onFocus={({ currentTarget }) => currentTarget.select()}
            className="mt-1 block min-h-11 w-full rounded-xl border-2 border-ink bg-paper px-3 font-mono"
          />
        </div>
      )}
      <p role="alert" className="text-sm font-semibold empty:hidden">
        {error}
      </p>
      <div className="flex flex-wrap gap-2.5 text-[0.9375rem]">
        <NeoButton onClick={() => void showCode()} className="flex-1 whitespace-nowrap">
          Relier l'extension
        </NeoButton>
        <NeoButton
          disabled={isBusy}
          onClick={() => void signOut()}
          className="flex-1 whitespace-nowrap"
        >
          Se déconnecter
        </NeoButton>
      </div>
      <p className="text-[0.8125rem] text-muted">
        Se déconnecter retire vos données de ce navigateur et délie l'extension. Elles restent dans
        votre compte.
      </p>
      <NeoButton
        disabled={isBusy}
        onClick={() => void deleteAccount()}
        className="w-full py-2 text-[0.9375rem]"
      >
        <Icon name="trash" className="size-5 text-crimson" />
        Supprimer mon compte et mes données cloud
      </NeoButton>
    </>
  );
}

function SignIn({ hasGoogle }: { hasGoogle: boolean }) {
  // Google sends the user back here with a code when it did not work.
  const params = useSearchParams();
  const failedCode = params.get("error");
  const next = readNext(params);
  const { holdConversation } = useLive();
  const [error, setError] = useState(failedCode ? explainAuth({ code: failedCode }) : "");
  const [isNew, setIsNew] = useState(params.has("new"));
  const [isBusy, setIsBusy] = useState(false);

  async function submit(form: FormData) {
    const read = (name: string) => String(form.get(name) ?? "").trim();
    const email = read("email");
    // Spaces may be part of a password.
    const password = String(form.get("password"));
    setIsBusy(true);
    setError("");
    const { error } = isNew
      ? await authClient.signUp.email({ name: read("name"), email, password })
      : await authClient.signIn.email({ email, password });
    setIsBusy(false);
    if (error) setError(explainAuth(error));
  }

  async function signInWithGoogle() {
    setIsBusy(true);
    holdConversation();
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: next ?? "/settings",
      errorCallbackURL: next ? `/settings?next=${next}` : "/settings",
    });
    setIsBusy(false);
    if (!error) return;
    // Still on this page, which has the conversation.
    release();
    setError(explainAuth(error));
  }

  return (
    <>
      <p className="text-sm">
        Vous êtes en mode invité : sous-titres, résumé et phrases rapides fonctionnent sans compte.
        Un compte enregistre vos sessions et vos propres phrases sur tous vos appareils, et permet
        plus de demandes à l'IA.
      </p>
      <form
        className="space-y-3 text-[0.9375rem]"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(new FormData(event.currentTarget));
        }}
      >
        {isNew && <Field label="Nom" name="name" autoComplete="name" maxLength={100} />}
        <Field label="E-mail" name="email" type="email" autoComplete="email" />
        <Field
          label={
            isNew ? `Mot de passe (${MIN_PASSWORD_LENGTH} caractères ou plus)` : "Mot de passe"
          }
          name="password"
          type="password"
          autoComplete={isNew ? "new-password" : "current-password"}
          minLength={isNew ? MIN_PASSWORD_LENGTH : undefined}
        />
        <p role="alert" className="text-sm font-semibold empty:hidden">
          {error}
        </p>
        <NeoButton type="submit" tone="crimson" disabled={isBusy} className="w-full">
          {isNew ? "Créer mon compte" : "Se connecter"}
        </NeoButton>
      </form>
      {hasGoogle && (
        <NeoButton disabled={isBusy} onClick={() => void signInWithGoogle()} className="w-full">
          Continuer avec Google
        </NeoButton>
      )}
      <button
        type="button"
        onClick={() => {
          setIsNew(!isNew);
          setError("");
        }}
        className="min-h-11 w-full text-sm underline"
      >
        {isNew ? "J'ai déjà un compte" : "Créer un compte"}
      </button>
    </>
  );
}

function Field({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="block">
      {label}
      <input
        required
        className="mt-1 block min-h-11 w-full rounded-xl border-2 border-ink bg-surface px-3"
        {...props}
      />
    </label>
  );
}
