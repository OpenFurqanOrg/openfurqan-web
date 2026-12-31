// @ts-check
/// <reference lib="webworker" />

/** @type {ServiceWorkerGlobalScope} */
const sw = /** @type {ServiceWorkerGlobalScope} */ (/** @type {unknown} */ (self));

const serviceWorkerUrl = new URL(sw.location.href);
const CACHE_VERSION = serviceWorkerUrl.searchParams.get("v") || "dev";
const SHELL_CACHE = `quran-shell-${CACHE_VERSION}`;
const FONT_CACHE = `quran-fonts-${CACHE_VERSION}`;
const ASSET_CACHE = `quran-assets-${CACHE_VERSION}`;
const ACTIVE_CACHES = [SHELL_CACHE, FONT_CACHE, ASSET_CACHE];
// These open without internet, with the surahs the reader has opened before.
const APP_PAGES = ["/", "/memorization"];
// Taken only if the page has loaded them already, so a first visit downloads nothing more.
const TEXT_FONTS = [
  "/fonts/KFGQPC-Hafs.woff2",
  "/fonts/KFGQPC-HafsSmart.woff2",
  "/fonts/ScheherazadeNew.woff2",
  "/fonts/UthmanNaskh.woff2"
];
const AUDIO_HOSTS = new Set(["everyayah.com", "audio.qurancdn.com"]);
const PRECACHE_URLS = [
  "/offline.html",
  "/manifest.json",
  "/favicon.ico",
  "/favicon-16x16.png",
  "/favicon-32x32.png",
  "/favicon-48x48.png",
  "/favicon-96x96.png",
  "/apple-touch-icon.png",
  "/icons/openfurqan-app-v6-192.png",
  "/icons/openfurqan-app-v6-512.png",
  "/icons/openfurqan-maskable-v6-192.png",
  "/icons/openfurqan-maskable-v6-512.png"
];

sw.addEventListener("install", /** @param {ExtendableEvent} event */ (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

sw.addEventListener("activate", /** @param {ExtendableEvent} event */ (event) => {
  event.waitUntil((async () => {
    const old = await oldCaches();
    // Page fonts follow the data, so they never outlive an update.
    const outdated = (await savedPages(old)).length ? old.filter((name) => name.startsWith("quran-fonts-")) : old;
    await Promise.all(outdated.map((name) => caches.delete(name)));
    await sw.clients.claim();
  })());
});

sw.addEventListener("message", /** @param {ExtendableMessageEvent} event */ (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    void sw.skipWaiting();
  }
  if (event.data?.type === "KEEP_PAGE" && APP_PAGES.includes(event.data.path)) {
    // Without internet the pages kept before stay as they are.
    event.waitUntil(keepPage(event.data.path).catch(() => {}));
  }
});

async function oldCaches() {
  return (await caches.keys()).filter((name) => name.startsWith("quran-") && !ACTIVE_CACHES.includes(name));
}

/** @param {string[]} cacheNames */
async function savedPages(cacheNames) {
  const saved = await Promise.all(APP_PAGES.map(async (path) => {
    const copies = await Promise.all(cacheNames.map((cacheName) => caches.match(path, { cacheName, ignoreVary: true })));
    return copies.some(Boolean) ? path : "";
  }));
  return saved.filter(Boolean);
}

/**
 * Keeps the page and what it needs to start, and renews the other pages kept before an update.
 * The old copies go only once the new ones are complete.
 * @param {string} path
 */
async function keepPage(path) {
  const [shell, assets, fonts] = await Promise.all([SHELL_CACHE, ASSET_CACHE, FONT_CACHE].map((name) => caches.open(name)));
  const old = await oldCaches();
  const paths = new Set([path, ...(await savedPages(old))]);

  await Promise.all([...paths].map(async (page) => {
    if (await shell.match(page, { ignoreVary: true })) return;
    const response = await fetch(page);
    if (!response.ok || response.redirected) throw new Error(`${page} can't be kept.`);
    const files = new Set((await response.clone().text()).match(/\/_next\/static\/[\w./~-]+\.(?:js|css)/g));
    const later = await Promise.all([...files].map((file) => keepFile(assets, file)));
    // The page fetches these again by itself, so one that is missing here doesn't matter.
    await Promise.all(later.flat().map((file) => keepFile(assets, file).catch(() => {})));
    await shell.put(page, response);
  }));

  await Promise.all(TEXT_FONTS.map(async (font) => {
    if (await fonts.match(font)) return;
    await fonts.add(new Request(font, { cache: "only-if-cached", mode: "same-origin" })).catch(() => {});
  }));
  await Promise.all(old.map((name) => caches.delete(name)));
}

/**
 * Keeps a file, and returns those it names: what the page fetches later, such as Study mode.
 * @param {Cache} assets
 * @param {string} file
 */
async function keepFile(assets, file) {
  if (!(await assets.match(file))) await assets.add(file);
  const text = file.endsWith(".js") ? await (await assets.match(file))?.text() : "";
  return (text?.match(/static\/chunks\/[\w./~-]+\.(?:js|css)/g) ?? []).map((name) => `/_next/${name}`);
}

sw.addEventListener("fetch", /** @param {FetchEvent} event */ (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET") {
    return;
  }

  if (!url.protocol.startsWith("http")) {
    return;
  }

  if (AUDIO_HOSTS.has(url.hostname)) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(handleNavigationRequest(request));
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    return;
  }

  if (url.origin === sw.location.origin && request.destination === "font") {
    event.respondWith(cacheFirst(request, FONT_CACHE));
    return;
  }

  if (isCacheableShellAsset(url)) {
    event.respondWith(cacheFirst(request, SHELL_CACHE));
    return;
  }

  if (isImmutableBuildAsset(url)) {
    event.respondWith(cacheFirst(request, ASSET_CACHE));
  }
});

/** @param {Request} request */
async function handleNavigationRequest(request) {
  try {
    return await fetch(request);
  } catch {
    const { pathname } = new URL(request.url);
    const page = APP_PAGES.includes(pathname) && await caches.match(pathname, { ignoreVary: true });
    return page || await caches.match("/offline.html") || new Response("Offline", {
      status: 503,
      statusText: "Offline"
    });
  }
}

/**
 * @param {Request} request
 * @param {string} cacheName
 */
async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }

  // A page kept before an update still finds its own files.
  const networkResponse = await fetch(request).catch(async (error) => {
    const olderCopy = await caches.match(request);
    if (olderCopy) return olderCopy;
    throw error;
  });
  if (networkResponse.ok || networkResponse.type === "opaque") {
    await cache.put(request, networkResponse.clone());
  }
  return networkResponse;
}

/** @param {URL} url */
function isImmutableBuildAsset(url) {
  return url.origin === sw.location.origin && url.pathname.startsWith("/_next/static/");
}

/** @param {URL} url */
function isCacheableShellAsset(url) {
  if (url.origin !== sw.location.origin) {
    return false;
  }

  return (
    url.pathname === "/manifest.json"
    || url.pathname === "/offline.html"
    || url.pathname === "/apple-touch-icon.png"
    || url.pathname === "/favicon.ico"
    || url.pathname.startsWith("/favicon-")
    || url.pathname.startsWith("/icons/")
  );
}
