import type { Language } from "@blablascreen/ai-core";
import type { Category } from "./phrases";

export interface Session {
  id: string;
  /** Milliseconds since 1970. */
  createdAt: number;
  language: Language;
  transcript: string;
  bullets: string[];
  keywords: string[];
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

/** Runs one operation, and resolves once it is safely written. */
async function run<T>(
  name: (typeof STORES)[number],
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const transaction = (await open()).transaction(name, mode);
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

export const listSessions = async () =>
  (await run<Session[]>("sessions", "readonly", (store) => store.getAll())).sort(newestFirst);

export const deleteSession = (id: string) =>
  run("sessions", "readwrite", (store) => store.delete(id));

// Categories were renamed after the first version.
const RENAMED: Record<string, Category> = {
  "Cours / Fac": "Travail/Réunion",
  "Admin / Santé": "Santé/Admin",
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
