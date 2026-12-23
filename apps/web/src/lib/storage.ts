import type { Language } from "@blablascreen/ai-core";
import type { Category } from "./phrases";

export interface Message {
  speaker: "me" | "other";
  text: string;
  /** Milliseconds since 1970. Unknown in sessions saved by the first version. */
  at?: number;
}

export interface Session {
  id: string;
  /** When the conversation began, in milliseconds since 1970. */
  createdAt: number;
  /** Unknown in sessions saved by the first version. */
  durationSeconds?: number;
  languages: Language[];
  title: string;
  messages: Message[];
  bullets: string[];
  keywords: string[];
}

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

async function begin(name: (typeof STORES)[number], mode: IDBTransactionMode) {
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
  name: (typeof STORES)[number],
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

/** Adds the session, or replaces the one with the same id. */
export const saveSession = (session: Session) =>
  run("sessions", "readwrite", (store) => store.put(session));

const newestFirst = (a: { createdAt: number }, b: { createdAt: number }) =>
  b.createdAt - a.createdAt;

export async function listSessions(): Promise<Session[]> {
  const sessions = await run<(Session | OldSession)[]>("sessions", "readonly", (store) =>
    store.getAll(),
  );
  return sessions.map(upgradeSession).sort(newestFirst);
}

export const deleteSession = (id: string) =>
  run("sessions", "readwrite", (store) => store.delete(id));

// Categories were renamed since the first versions.
const RENAMED: Record<string, Category> = {
  "Cours / Fac": "Travail",
  "Travail/Réunion": "Travail",
  "Admin / Santé": "Santé / Admin",
  "Santé/Admin": "Santé / Admin",
};

export async function listPhrases(): Promise<CustomPhrase[]> {
  const phrases = await run<CustomPhrase[]>("phrases", "readonly", (store) => store.getAll());
  return phrases
    .map((phrase) => ({ ...phrase, category: RENAMED[phrase.category] ?? phrase.category }))
    .sort(newestFirst);
}

export const savePhrase = (phrase: CustomPhrase) =>
  run("phrases", "readwrite", (store) => store.put(phrase));

export const deletePhrase = (id: string) =>
  run("phrases", "readwrite", (store) => store.delete(id));
