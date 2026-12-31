import { requestToPromise, transactionToPromise } from "./indexedDb";

/**
 * Copies of what the reader has opened, so it opens at once the next time and without internet.
 * They are in IndexedDB, apart from the reader's own bookmarks and notes, and are never needed:
 * every failure here means the text is asked for again.
 */

export type SavedCopy<T> = { key: string; timestamp: number; data: T };

const DB_NAME = "openfurqan_saved_copies";
const STORE_NAME = "responses";
const BY_AGE = "timestamp";
const MAX_COPIES = 300;
// Safari can leave a database request unanswered. The text is then asked for as if there were no copy.
const READ_TIMEOUT_MS = 1500;

let opening: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME, { keyPath: "key" }).createIndex(BY_AGE, BY_AGE);
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onclose = () => { opening = null; };
      database.onversionchange = () => {
        database.close();
        opening = null;
      };
      resolve(database);
    };
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    opening = null;
    throw error;
  });
  return opening;
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => Promise<T>): Promise<T> {
  const attempt = async () => {
    const database = await openDb();
    return run(database.transaction(STORE_NAME, mode).objectStore(STORE_NAME));
  };
  try {
    return await attempt();
  } catch {
    // An iPhone drops the connection while the page is in the background.
    opening = null;
    return attempt();
  }
}

async function keepNewest(store: IDBObjectStore, count: number) {
  const oldestFirst = await requestToPromise(store.index(BY_AGE).getAllKeys());
  oldestFirst.slice(0, Math.max(0, oldestFirst.length - count)).forEach((key) => store.delete(key));
}

export async function readCopy<T>(key: string): Promise<SavedCopy<T> | null> {
  if (typeof window === "undefined" || !window.indexedDB) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      withStore("readonly", async (store) => {
        const copy = (await requestToPromise(store.get(key))) as SavedCopy<T> | undefined;
        return copy ?? null;
      }),
      new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), READ_TIMEOUT_MS); })
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function saveCopy<T>(copy: SavedCopy<T>): Promise<void> {
  if (typeof window === "undefined" || !window.indexedDB) return;
  try {
    await withStore("readwrite", async (store) => {
      const done = transactionToPromise(store.transaction);
      store.put(copy);
      await Promise.all([keepNewest(store, MAX_COPIES), done]);
    });
  } catch {
    // The phone is short of space: give half of it back.
    await withStore("readwrite", (store) => keepNewest(store, MAX_COPIES / 2)).catch(() => {});
  }
}
