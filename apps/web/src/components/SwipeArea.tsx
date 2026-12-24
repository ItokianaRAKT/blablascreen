"use client";

import { usePathname, useRouter } from "next/navigation";
import { useRef, type ReactNode } from "react";
import { swipeTarget } from "../lib/tabs";

// Phones keep the edges for their own "back" gesture.
const EDGE_PX = 24;
const OWN_GESTURES = "input, textarea, select, [data-no-swipe]";

/** The page, which a horizontal swipe changes for the next or previous tab. */
export function SwipeArea({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const start = useRef<{ x: number; y: number }>(null);
  return (
    <main
      // "relative" keeps the sr-only texts inside: they would make the whole page scroll.
      className="relative min-h-0 flex-1 touch-pan-y touch-pinch-zoom overflow-y-auto"
      onTouchStart={({ touches, target }) => {
        const { clientX: x, clientY: y } = touches[0]!;
        const isFree =
          touches.length === 1 &&
          x > EDGE_PX &&
          x < window.innerWidth - EDGE_PX &&
          !(target as Element).closest(OWN_GESTURES);
        start.current = isFree ? { x, y } : null;
      }}
      onTouchEnd={({ changedTouches }) => {
        if (!start.current || !getSelection()?.isCollapsed) return;
        const { clientX, clientY } = changedTouches[0]!;
        const { x, y } = start.current;
        const target = swipeTarget(pathname, clientX - x, clientY - y);
        if (target) router.push(target);
      }}
    >
      {children}
    </main>
  );
}
