import type { Language, Message, Session } from "@blablascreen/ai-core";
import { readAccount } from "./account";
import type { Category } from "./phrases";

/** What the first version saved: one text, with "Moi : " before the user's lines. */
interface OldSession {
  id: string;
  createdAt: number;
  language: Language;
  transcript: string;
  bullets: string[];
  keywords: string[];
}

export function upgradeSession(session: Session | OldSession): Session {
  if ("messages" in session) return session;
  const { transcript, language, ...rest } = session;
  const messages = transcript.split("\n").map((line): Message => {
    const text = line.replace(/^Moi : /, "");
    return { speaker: text === line ? "other" : "me", text };
  });
  return { ...rest, languages: [language], title: "", messages };
}

export interface CustomPhrase {
  id: string;
  createdAt: number;
  language: Language;
  category: Category;
  text: string;
}

// The length is the database version, so add new stores at the end.
const STORES = ["sessions", "phrases"] as const;

let database: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("blablascreen", STORES.length);
    request.onupgradeneeded = () => {
      for (const store of STORES) {
        if (!request.result.objectStoreNames.contains(store)) {
          request.result.createObjectStore(store, { keyPath: "id" });
        }
      }
    };
    request.onsuccess = () => {
      // Safari may close it by itself.
      request.result.onclose = () => (database = undefined);
      // Lets another tab upgrade the database.
      request.result.onversionchange = () => {
        request.result.close();
        database = undefined;
      };
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  }).catch((error: unknown) => {
    database = undefined;
    throw error;
  });
  return database;
}

async function begin(name: Store, mode: IDBTransactionMode) {
  try {
    return (await open()).transaction(name, mode);
  } catch {
    // The connection was closed without a word: a new one works.
    database = undefined;
    return (await open()).transaction(name, mode);
  }
}

/** Asks the browser to keep the data: Safari erases it after 7 days without a visit. */
export const keepStorage = async () => {
  await navigator.storage?.persist?.().catch(() => false);
};

/** Runs one operation, and resolves once it is safely written. */
async function run<T>(
  name: Store,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const transaction = await begin(name, mode);
  const request = operation(transaction.objectStore(name));
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

export type Store = (typeof STORES)[number];

/** What sync needs to know about a session or a phrase. All absent in what guests save. */
export interface SyncMarks {
  /** When the user changed it. */
  updatedAt?: number;
  /** The account it belongs to: another user of this browser must not receive it. */
  ownerId?: string;
  /** The account has this version. */
  isSent?: boolean;
  /** Only kept until the account knows. */
  isDeleted?: boolean;
}

export type Saved = { id: string; createdAt: number } & SyncMarks;

const listeners = new Set<(source: "user" | "sync") => void>();

/** Tells when the user or the sync changed something. Returns how to stop. */
export function onSaved(listener: (source: "user" | "sync") => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function tellSaved(source: "user" | "sync") {
  for (const listener of listeners) listener(source);
}

/** Changes one item in one step. `next` gives the new item, null to erase it, or undefined. */
export async function change(
  name: Store,
  id: string,
  next: (old: Saved | undefined) => Saved | null | undefined,
): Promise<void> {
  const transaction = await begin(name, "readwrite");
  const store = transaction.objectStore(name);
  const request = store.get(id);
  request.onsuccess = () => {
    const item = next(request.result as Saved | undefined);
    if (item) store.put(item);
    else if (item === null) store.delete(id);
  };
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}

async function save(name: Store, item: Saved) {
  const marks: SyncMarks = { updatedAt: Date.now(), ownerId: readAccount()?.userId };
  await run(name, "readwrite", (store) => store.put({ ...item, ...marks }));
  tellSaved("user");
}

async function remove(name: Store, id: string) {
  const ownerId = readAccount()?.userId;
  await change(name, id, () =>
    ownerId ? { id, createdAt: 0, updatedAt: Date.now(), ownerId, isDeleted: true } : null,
  );
  tellSaved("user");
}

// Categories were renamed since the first versions.
const RENAMED: Record<string, Category> = {
  "Cours / Fac": "Travail",
  "Travail/Réunion": "Travail",
  "Admin / Santé": "Santé / Admin",
  "Santé/Admin": "Santé / Admin",
};

const upgradePhrase = (phrase: CustomPhrase): CustomPhrase => ({
  ...phrase,
  category: RENAMED[phrase.category] ?? phrase.category,
});

/** Everything, with what is waiting to be deleted from the account. */
export async function listAll(name: Store): Promise<Saved[]> {
  const items = await run<Saved[]>(name, "readonly", (store) => store.getAll());
  return items.map((item) => {
    if (item.isDeleted) return item;
    return name === "sessions"
      ? upgradeSession(item as Session | OldSession)
      : upgradePhrase(item as CustomPhrase);
  });
}

async function list(name: Store): Promise<Saved[]> {
  const items = (await listAll(name)).filter(({ isDeleted }) => !isDeleted);
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

/** The newest first. */
export const listSessions = () => list("sessions") as Promise<Session[]>;
export const listPhrases = () => list("phrases") as Promise<CustomPhrase[]>;

/** Adds the session, or replaces the one with the same id. */
export const saveSession = (session: Session) => save("sessions", session);
export const savePhrase = (phrase: CustomPhrase) => save("phrases", phrase);

export const deleteSession = (id: string) => remove("sessions", id);
export const deletePhrase = (id: string) => remove("phrases", id);
