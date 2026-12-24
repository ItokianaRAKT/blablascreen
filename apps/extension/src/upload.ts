import { ApiError, createClient } from "@blablascreen/ai-core";
import { toSession } from "./export";
import { DEFAULT_SETTINGS, type Capture, type Settings, type StoredSession } from "./state";

/** The version of each session that an account already has. */
type Uploaded = Record<string, number>;

const versionOf = ({ updatedAt, createdAt }: StoredSession) => updatedAt ?? createdAt;

async function uploadOnce() {
  const local = await chrome.storage.local.get<Record<string, unknown>>(null);
  const settings = { ...DEFAULT_SETTINGS, ...(local.settings as Partial<Settings> | undefined) };
  if (!settings.accountToken) return;
  const { capture } = await chrome.storage.session.get<{ capture?: Capture | null }>("capture");
  // Kept when another account is linked, so that it does not receive the sessions of the first.
  const uploaded = (local.uploaded ?? {}) as Uploaded;
  const { uploadSession } = createClient(() => settings);

  for (const [key, value] of Object.entries(local)) {
    if (!key.startsWith("session:")) continue;
    const session = value as StoredSession;
    const updatedAt = versionOf(session);
    // The one being captured goes once it is over, rather than at each sentence.
    if (session.id === capture?.sessionId || uploaded[session.id] === updatedAt) continue;
    try {
      await uploadSession({ ...toSession(session), updatedAt });
    } catch (error) {
      // It is too long, for example: the others must still go.
      if (error instanceof ApiError && error.status === 400) continue;
      if (error instanceof ApiError && error.status === 401) await unlink(settings.accountToken);
      throw error;
    }
    uploaded[session.id] = updatedAt;
    await chrome.storage.local.set({ uploaded });
  }
}

/** The user signed out on the web app, or the token is too old. */
async function unlink(token: string) {
  const { settings } = await chrome.storage.local.get<{ settings: Settings }>("settings");
  // Linked again in the meantime.
  if (settings.accountToken !== token) return;
  await chrome.storage.local.set({ settings: { ...settings, accountToken: "", accountEmail: "" } });
  await chrome.storage.session.set({
    notice: "L'extension n'est plus reliée à votre compte. Reliez-la de nouveau dans Réglages.",
  });
}

let running: Promise<void> | undefined;
let isAskedAgain = false;

/** Copies the finished sessions to the user's account, if the extension is linked to one. */
export function uploadSessions(): Promise<void> {
  isAskedAgain = Boolean(running);
  running ??= (async () => {
    try {
      do {
        isAskedAgain = false;
        await uploadOnce();
      } while (isAskedAgain);
    } catch (error) {
      // They stay here, and go the next time.
      console.warn("Could not upload the sessions:", error);
    } finally {
      running = undefined;
    }
  })();
  return running;
}
