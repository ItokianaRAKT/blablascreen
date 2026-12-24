import type { Segment } from "@blablascreen/ai-core";

const KEY = "blablascreen-held";

/** Keeps the conversation in this tab while the user signs in on Google's page. */
export function hold(segments: Segment[]) {
  try {
    if (segments.length > 0) sessionStorage.setItem(KEY, JSON.stringify(segments));
  } catch {
    // Storage is blocked or full: the browser then warns before it leaves the page.
  }
}

export function isHeld(): boolean {
  try {
    return sessionStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

/** Gives the conversation back, once. */
export function release(): Segment[] {
  try {
    const segments = JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as Segment[];
    sessionStorage.removeItem(KEY);
    return segments;
  } catch {
    return [];
  }
}
