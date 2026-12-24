import { readAccount } from "./account";

/**
 * Whether someone is signed in, or undefined until it is known. When the server does not answer,
 * as offline, this browser remembers who was.
 */
export function readAccess(
  { data, error, isPending }: { data: unknown; error: unknown; isPending: boolean },
  previous: boolean | undefined,
): boolean | undefined {
  if (data) return true;
  if (!isPending && !error) return false;
  return previous ?? (readAccount() ? true : isPending ? undefined : false);
}

/** What opens on Live. A conversation is never covered, even when the user's session ends. */
export function readEntry({
  canSave,
  isGuest,
  hasConversation,
}: {
  canSave: boolean | undefined;
  isGuest: boolean;
  hasConversation: boolean;
}): "app" | "loading" | "welcome" {
  if (canSave || isGuest || hasConversation) return "app";
  return canSave === undefined ? "loading" : "welcome";
}
