"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { PapiconName } from "../lib/papicons";
import { TABS } from "../lib/tabs";
import { useLive } from "./live/LiveProvider";
import { Papicon } from "./Papicon";

const ICONS: Record<(typeof TABS)[number]["href"], PapiconName> = {
  "/": "text-bubble-2",
  "/sessions": "archive",
  "/settings": "gears",
};

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { isHearing, setIsListening } = useLive();
  const isLive = pathname === "/";
  return (
    <header className="mx-auto w-full max-w-2xl shrink-0 space-y-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex h-10 items-center justify-between gap-2">
        <p className="font-display text-xl font-bold tracking-tight">BlaBlaScreen</p>
        {isHearing && (
          <button
            type="button"
            aria-label={isLive ? "Écoute... Mettre le micro en pause" : "Écoute... Revenir à Live"}
            onClick={() => (isLive ? setIsListening(false) : router.push("/"))}
            className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full border-2 border-ink bg-crimson px-3 text-sm font-bold text-charcoal motion-safe:animate-listening"
          >
            <span className="size-2.5 rounded-full bg-charcoal motion-safe:animate-pulse" />
            <Papicon name="microphone" className="size-4.5" />
            Écoute...
          </button>
        )}
      </div>
      <nav
        aria-label="Navigation principale"
        className="rounded-xl border-2 border-ink bg-surface p-1 shadow-neo short:group-has-[textarea:focus]/app:hidden"
      >
        <ul className="grid grid-cols-3 gap-1">
          {TABS.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={pathname === href ? "page" : undefined}
                className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-bold active:translate-y-px aria-[current=page]:bg-ink aria-[current=page]:text-paper"
              >
                <Papicon name={ICONS[href]} className="size-4.5" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
