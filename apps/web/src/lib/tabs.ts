export const TABS = [
  { href: "/", label: "Live" },
  { href: "/sessions", label: "Sessions" },
  { href: "/settings", label: "Réglages" },
] as const;

const MIN_SWIPE_PX = 60;

/** The tab a finger's move leads to, if it is a clear horizontal swipe. */
export function swipeTarget(pathname: string, dx: number, dy: number) {
  if (Math.abs(dx) < MIN_SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 2) return undefined;
  const index = TABS.findIndex(({ href }) => href === pathname);
  return index < 0 ? undefined : TABS[index + (dx < 0 ? 1 : -1)]?.href;
}
