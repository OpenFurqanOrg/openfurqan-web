import { removeOldCopies } from "./browserStorage";
import { readCopy, saveCopy, type SavedCopy } from "./savedCopies";

type Fetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

type CacheEntry<T> = {
  timestamp: number;
  data: T;
};

export type FetchJSONOptions = {
  ttl?: number;
  retries?: number;
  retryDelay?: number;
  cacheKey?: string;
  fetcher?: Fetcher;
  persist?: boolean;
  staleWhileRevalidate?: boolean;
  signal?: AbortSignal;
};

const cache = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
// An older copy is shown only when the text can't be loaded.
const MAX_STALE_MS = 7 * 24 * 60 * 60 * 1000;
let hasRemovedOldCopies = false;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const isAbortError = (error: unknown): boolean => {
  return error instanceof Error && error.name === "AbortError";
};

export async function fetchJSON<T = unknown>(url: string, options: FetchJSONOptions = {}): Promise<T> {
  const {
    ttl = 0,
    retries = 0,
    retryDelay = 300,
    cacheKey = url,
    fetcher = fetch,
    persist = false,
    staleWhileRevalidate = false,
    signal
  } = options;

  const now = Date.now();
  let staleEntry: CacheEntry<T> | null = null;
  if (ttl > 0 && cache.has(cacheKey)) {
    const entry = cache.get(cacheKey) as CacheEntry<T> | undefined;
    if (entry) {
      if (now - entry.timestamp < ttl) {
        return entry.data as T;
      }
      if (staleWhileRevalidate) {
        staleEntry = entry;
      }
    }
  }

  let savedCopy: SavedCopy<T> | null = null;
  if (persist && ttl > 0 && !staleEntry) {
    if (!hasRemovedOldCopies) {
      hasRemovedOldCopies = true;
      removeOldCopies();
    }
    savedCopy = await readCopy<T>(cacheKey);
    signal?.throwIfAborted();
    if (savedCopy) {
      const entry: CacheEntry<T> = { timestamp: savedCopy.timestamp, data: savedCopy.data };
      const age = now - entry.timestamp;
      if (age < ttl) {
        cache.set(cacheKey, entry);
        return entry.data;
      }
      if (staleWhileRevalidate && age < MAX_STALE_MS) {
        cache.set(cacheKey, entry);
        staleEntry = entry;
      }
    }
  }

  const performFetch = async (): Promise<T> => {
    let attempt = 0;
    while (true) {
      try {
        const response = await fetcher(url, { signal });
        if (!response.ok) {
          let errorMessage = `Request failed (${response.status})`;
          try {
            const body = await response.json();
            if (typeof body === "object" && body && "error" in body) {
              errorMessage = String((body as { error?: string }).error || errorMessage);
            }
          } catch {
            // body wasn't JSON — use the default status message
          }
          throw new Error(errorMessage);
        }
        const payload = (await response.json()) as T;
        if (ttl > 0) {
          const entry: CacheEntry<T> = { timestamp: Date.now(), data: payload };
          cache.set(cacheKey, entry);
          if (persist) void saveCopy({ key: cacheKey, ...entry });
        }
        return payload;
      } catch (error) {
        // Don't retry or report AbortErrors - they're expected cancellations
        if (isAbortError(error)) {
          throw error;
        }
        attempt += 1;
        if (attempt > retries) {
          throw error;
        }
        await sleep(retryDelay);
      }
    }
  };

  const startRequest = () => {
    const request = performFetch();

    // Abort signals belong to one component/effect lifecycle. Sharing that
    // promise would let one consumer abort another consumer's identical
    // request (notably during React Strict Mode's setup/cleanup replay).
    if (signal) return request;

    inflight.set(cacheKey, request);
    request.finally(() => inflight.delete(cacheKey)).catch(() => { });
    return request;
  };

  if (staleEntry) {
    if (!inflight.has(cacheKey)) {
      startRequest().catch(() => { });
    }
    return staleEntry.data as T;
  }

  try {
    const shared = signal ? undefined : (inflight.get(cacheKey) as Promise<T> | undefined);
    return await (shared ?? startRequest());
  } catch (error) {
    // Without internet, a copy of any age is better than nothing.
    if (!savedCopy || isAbortError(error)) throw error;
    return savedCopy.data;
  }
}

export function clearApiCache() {
  cache.clear();
  inflight.clear();
}
