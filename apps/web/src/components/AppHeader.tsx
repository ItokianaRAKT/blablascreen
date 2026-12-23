"use client";

import { Icon, LanguageToggle } from "@blablascreen/ui";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { updateSettings } from "../lib/settings";
import { TABS } from "../lib/tabs";
import { useLive } from "./live/LiveProvider";

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { isHearing, setIsListening, language } = useLive();
  const isLive = pathname === "/";
  return (
    <header className="@container shrink-0 border-b-2 border-ink px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3.5">
      <div className="flex h-9 items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-ink text-white">
          <Icon name="message" />
        </span>
        {/* In large text, a narrow phone has no room for the name next to the controls. */}
        <p
          className={`font-display text-[1.1875rem] font-semibold tracking-tight ${isHearing ? "@max-[22rem]:sr-only" : "@max-[16rem]:sr-only"}`}
        >
          BlaBlaScreen
        </p>
        <div className="ml-auto flex items-center gap-2">
          {isHearing && (
            <button
              type="button"
              aria-label={isLive ? "Écoute. Mettre le micro en pause" : "Écoute. Revenir à Live"}
              onClick={() => (isLive ? setIsListening(false) : router.push("/"))}
              className="relative flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-crimson px-2.5 text-sm font-semibold text-white after:absolute after:-inset-1.5 motion-safe:animate-listening"
            >
              <span className="size-1.5 rounded-full bg-white motion-safe:animate-pulse @max-[16rem]:hidden" />
              <Icon name="microphone" className="size-4" />
              Écoute
            </button>
          )}
          <LanguageToggle
            language={language}
            onChange={(language) => updateSettings({ language })}
          />
        </div>
      </div>
      <nav
        aria-label="Navigation principale"
        className="mt-3 rounded-xl border-2 border-ink bg-surface p-0.5 shadow-neo short:group-has-[textarea:focus]/app:hidden"
      >
        <ul className="grid grid-cols-3">
          {TABS.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={pathname === href ? "page" : undefined}
                className="flex min-h-9 items-center justify-center rounded-lg border-2 border-transparent font-semibold @max-[16rem]:text-xs active:translate-y-px aria-[current=page]:border-ink aria-[current=page]:bg-marker"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
