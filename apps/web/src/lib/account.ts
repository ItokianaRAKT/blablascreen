/** Who this browser syncs with, and how far. Absent for guests and after a sign-out. */
export interface SyncState {
  userId: string;
  cursors: { sessions: number; phrases: number };
}

const KEY = "blablascreen-account";

export function readAccount(): SyncState | undefined {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? "null") as SyncState | null) ?? undefined;
  } catch {
    // Storage is blocked or corrupt.
    return undefined;
  }
}

export function writeAccount(state: SyncState | undefined) {
  try {
    if (state) localStorage.setItem(KEY, JSON.stringify(state));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked: this browser stays a guest.
  }
}
