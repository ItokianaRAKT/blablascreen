import { ApiError } from "@blablascreen/ai-core";
import type { SavedPage } from "../server/saved";
import { readAccount, writeAccount } from "./account";
import { call } from "./api";
import { change, listAll, tellSaved, type Saved, type Store } from "./storage";

const STORES: Store[] = ["sessions", "phrases"];

const versionOf = ({ updatedAt, createdAt }: Saved) => updatedAt ?? createdAt;

/** What to keep of an item that also came from the account. Undefined changes nothing. */
export function merge(local: Saved | undefined, remote: Saved, ownerId: string): Saved | undefined {
  const isWaiting = local && !local.isSent;
  // A deletion always wins, and so does a later change.
  if (isWaiting && (local.isDeleted || versionOf(local) > versionOf(remote))) return undefined;
  return { ...remote, ownerId, isSent: true };
}

/** What this user still has to send. The data of another user of this browser stays here. */
export const isToSend = ({ isSent, ownerId }: Saved, userId: string) =>
  !isSent && (ownerId ?? userId) === userId;

/** Brings the changes made on other devices. Returns false if someone else is signed in. */
async function pull(name: Store, userId: string): Promise<boolean> {
  let hasMore = true;
  while (hasMore) {
    const account = readAccount();
    if (account?.userId !== userId) return false;
    const page = await call<SavedPage<Saved>>("GET", `user/${name}?since=${account.cursors[name]}`);
    if (page.userId !== userId) return false;
    for (const id of page.deleted) await change(name, id, () => null);
    for (const item of page.items) {
      await change(name, item.id, (local) => merge(local, item, userId));
    }
    // Other pages of the app may have moved it, but reading twice is harmless.
    const now = readAccount();
    if (now?.userId !== userId) return false;
    writeAccount({ ...now, cursors: { ...now.cursors, [name]: page.cursor } });
    if (page.deleted.length + page.items.length > 0) tellSaved("sync");
    hasMore = page.hasMore;
  }
  return true;
}

/** Sends one item. Returns false if the account refuses it. */
async function push(name: Store, item: Saved, userId: string): Promise<boolean> {
  const { id } = item;
  try {
    if (item.isDeleted) await call("DELETE", `user/${name}?id=${encodeURIComponent(id)}`);
    else await call("POST", `user/${name}`, { ...item, updatedAt: versionOf(item) });
  } catch (error) {
    // It is too long, for example: the others must still go.
    if (error instanceof ApiError && error.status === 400) return false;
    throw error;
  }
  await change(name, id, (local) => {
    // It changed again while it was being sent, or it is gone.
    if (!local || local.updatedAt !== item.updatedAt) return undefined;
    return local.isDeleted ? null : { ...local, ownerId: userId, isSent: true };
  });
  return true;
}

async function syncOnce(): Promise<boolean> {
  const userId = readAccount()?.userId;
  if (!userId) return false;
  let isComplete = true;
  for (const name of STORES) {
    if (!(await pull(name, userId))) return false;
    for (const item of await listAll(name)) {
      if (isToSend(item, userId) && !(await push(name, item, userId))) isComplete = false;
    }
  }
  return isComplete;
}

let running: Promise<boolean> | undefined;
let isAskedAgain = false;

/** Makes this browser and the account the same. Returns false if something is left to do. */
export function sync(): Promise<boolean> {
  // What was just saved may have been missed by the sync in progress.
  isAskedAgain = Boolean(running);
  running ??= (async () => {
    try {
      let isComplete;
      do {
        isAskedAgain = false;
        isComplete = await syncOnce();
      } while (isAskedAgain);
      return isComplete;
    } catch {
      // Offline, or signed out elsewhere: what is not sent waits for the next time.
      return false;
    } finally {
      running = undefined;
    }
  })();
  return running;
}

/** Syncs with this account from now on. What a guest saved here goes to it. */
export function startSync(userId: string): Promise<boolean> {
  if (readAccount()?.userId !== userId) {
    writeAccount({ userId, cursors: { sessions: 0, phrases: 0 } });
  }
  return sync();
}

/** After a sign-out, erases from this browser what the account has. */
export async function forgetAccount(userId: string) {
  writeAccount(undefined);
  for (const name of STORES) {
    for (const { id } of await listAll(name)) {
      await change(name, id, (item) =>
        item?.isSent && item.ownerId === userId ? null : undefined,
      );
    }
  }
  tellSaved("sync");
}
