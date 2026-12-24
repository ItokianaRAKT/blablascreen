"use client";

import { Icon, NeoButton, NeoCard, NeoTitle } from "@blablascreen/ui";
import { useSearchParams } from "next/navigation";
import { useState, type ComponentProps } from "react";
import { authClient } from "../../lib/auth-client";
import type { SignInMethods } from "../../server/auth";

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

/** Signing in is optional: the whole app works without it. */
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
  if (data) return <Profile {...data.user} />;
  // Not while it loads, or the form would flash before a signed-in user.
  if (isPending) return <p className="text-sm text-muted">Chargement…</p>;
  return <SignIn hasGoogle={hasGoogle} />;
}

function Profile({ name, email }: { name: string; email: string }) {
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  async function signOut() {
    setIsBusy(true);
    const { error } = await authClient.signOut();
    setIsBusy(false);
    if (error) setError("La déconnexion a échoué. Vérifiez votre connexion à Internet.");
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
        <NeoButton disabled={isBusy} onClick={() => void signOut()} className="text-[0.9375rem]">
          Se déconnecter
        </NeoButton>
      </div>
      <p role="alert" className="text-sm font-semibold empty:hidden">
        {error}
      </p>
    </>
  );
}

function SignIn({ hasGoogle }: { hasGoogle: boolean }) {
  // Google sends the user back here with a code when it did not work.
  const failedCode = useSearchParams().get("error");
  const [error, setError] = useState(failedCode ? explainAuth({ code: failedCode }) : "");
  const [isNew, setIsNew] = useState(false);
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
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/settings",
      errorCallbackURL: "/settings",
    });
    setIsBusy(false);
    if (error) setError(explainAuth(error));
  }

  return (
    <>
      <p className="text-sm">
        Vous êtes en mode invité : tout fonctionne sans compte. Un compte permet plus de demandes à
        l'IA.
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
