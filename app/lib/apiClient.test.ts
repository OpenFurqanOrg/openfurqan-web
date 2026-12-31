import { beforeEach, describe, it, expect, vi } from "vitest";
import type { SavedCopy } from "./savedCopies";

const copies = vi.hoisted(() => new Map<string, SavedCopy<unknown>>());
vi.mock("./savedCopies", () => ({
  readCopy: async (key: string) => copies.get(key) ?? null,
  saveCopy: async (copy: SavedCopy<unknown>) => { copies.set(copy.key, copy); }
}));

import { fetchJSON, clearApiCache } from "./apiClient";

describe("apiClient.fetchJSON", () => {
  describe("with copies kept in the browser", () => {
    const payload = { ayahs: [{ number: 1, arabic: "بِسْمِ ٱللَّهِ", translations: {} }] };
    const options = { cacheKey: "surah-1", ttl: 1000, persist: true, staleWhileRevalidate: true };
    const keepCopy = (age: number) => copies.set("surah-1", { key: "surah-1", timestamp: Date.now() - age, data: payload });
    const offline = () => vi.fn().mockRejectedValue(new Error("offline"));

    beforeEach(() => {
      clearApiCache();
      copies.clear();
    });

    it.each([
      ["opened a minute ago", 60_000],
      ["opened months ago", 90 * 24 * 60 * 60 * 1000]
    ])("opens a surah %s without internet", async (_, age) => {
      keepCopy(age);
      await expect(fetchJSON("/api/surah/1", { ...options, fetcher: offline() })).resolves.toEqual(payload);
    });

    it("asks for the text again before showing a copy that is weeks old", async () => {
      keepCopy(30 * 24 * 60 * 60 * 1000);
      const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ayahs: [] }) });
      await expect(fetchJSON("/api/surah/1", { ...options, fetcher })).resolves.toEqual({ ayahs: [] });
      expect(copies.get("surah-1")?.data).toEqual({ ayahs: [] });
    });

    it("says so when there is neither internet nor a copy", async () => {
      await expect(fetchJSON("/api/surah/1", { ...options, fetcher: offline() })).rejects.toThrow("offline");
    });

    it("doesn't hand a copy to a page that has moved on", async () => {
      keepCopy(0);
      const controller = new AbortController();
      const request = fetchJSON("/api/surah/1", { ...options, fetcher: offline(), signal: controller.signal });
      controller.abort();
      await expect(request).rejects.toMatchObject({ name: "AbortError" });
    });

    it("keeps no copy in the space for the reader's notes", async () => {
      const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => payload });
      localStorage.clear();
      await fetchJSON("/api/surah/1", { ...options, fetcher });
      expect(copies.get("surah-1")?.data).toEqual(payload);
      expect(localStorage.length).toBe(0);
    });
  });

  it("caches responses within TTL", async () => {
    clearApiCache();
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true })
    });

    await fetchJSON("/api/test", { ttl: 1000, fetcher });
    await fetchJSON("/api/test", { ttl: 1000, fetcher });

    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("retries on failure", async () => {
    clearApiCache();
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true })
      });

    const result = await fetchJSON("/api/retry", { retries: 1, fetcher });
    expect(result).toEqual({ ok: true });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("throws on non-ok response", async () => {
    clearApiCache();
    const fetcher = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: "bad" })
    });

    await expect(fetchJSON("/api/error", { fetcher })).rejects.toThrow("bad");
  });

  it("does not let one abortable consumer cancel another", async () => {
    clearApiCache();
    let requestCount = 0;
    const fetcher = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      requestCount += 1;
      if (requestCount === 1) {
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const error = new Error("aborted");
            error.name = "AbortError";
            reject(error);
          });
        });
      }

      return Promise.resolve({
        ok: true,
        json: async () => ({ request: requestCount })
      } as Response);
    });
    const firstController = new AbortController();
    const secondController = new AbortController();

    const firstRequest = fetchJSON("/api/shared", {
      cacheKey: "shared",
      fetcher,
      signal: firstController.signal
    });
    const secondRequest = fetchJSON<{ request: number }>("/api/shared", {
      cacheKey: "shared",
      fetcher,
      signal: secondController.signal
    });

    firstController.abort();

    await expect(firstRequest).rejects.toMatchObject({ name: "AbortError" });
    await expect(secondRequest).resolves.toEqual({ request: 2 });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
