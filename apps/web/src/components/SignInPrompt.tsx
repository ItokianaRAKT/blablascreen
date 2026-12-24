"use client";

import { Icon, NeoButton, NeoCard } from "@blablascreen/ui";
import { useRouter } from "next/navigation";
import { useIsOnline } from "../lib/online";
import type { TABS } from "../lib/tabs";

/** Shown to guests in place of what needs an account. Signing in brings them back to `next`. */
export function SignInPrompt({
  children,
  next,
}: {
  children: string;
  next: (typeof TABS)[number]["href"];
}) {
  const router = useRouter();
  const isOnline = useIsOnline();
  return (
    <NeoCard className="shrink-0 space-y-3 p-3.5">
      <p role="status" className="flex items-center gap-3 text-[0.9375rem] font-semibold">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-marker">
          <Icon name="lock" />
        </span>
        {children}
      </p>
      <NeoButton
        tone="crimson"
        // Leaving for a page that cannot load would lose the conversation.
        disabled={!isOnline}
        onClick={() => router.push(`/settings?next=${next}`)}
        className="w-full py-2 text-[0.9375rem]"
      >
        <Icon name="user" />
        Se connecter ou créer un compte
      </NeoButton>
    </NeoCard>
  );
}
