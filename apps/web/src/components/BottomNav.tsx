"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [
  { href: "/", label: "Direct", icon: "M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4" },
  { href: "/sessions", label: "Cahier", icon: "M6 3h13v18H6zM3 8h5M3 16h5M11 8h5" },
  { href: "/phrases", label: "Raccourcis", icon: "M4 4h16v12H11l-5 4v-4H4zM8 10h8" },
  { href: "/settings", label: "Réglages", icon: "M4 7h16M4 17h16M9 4v6M15 14v6" },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigation principale"
      className="border-t-2 border-ink bg-paper pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-2xl">
        {PAGES.map(({ href, label, icon }) => (
          <li key={href} className="flex-1">
            <Link
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="group flex flex-col items-center py-1.5 text-xs font-bold -outline-offset-4"
            >
              <span className="rounded-lg border-2 border-transparent px-3 py-0.5 group-aria-[current=page]:border-ink group-aria-[current=page]:bg-marker group-aria-[current=page]:text-charcoal">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="size-5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
                >
                  <path d={icon} />
                </svg>
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
