// @ts-check

(() => {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;

  const currentScript = document.currentScript instanceof HTMLScriptElement
    ? document.currentScript
    : null;
  const registerVersion = currentScript
    ? new URL(currentScript.src, window.location.href).searchParams.get("v") || "dev"
    : "dev";
  const serviceWorkerUrl = `/sw.js?v=${encodeURIComponent(registerVersion)}`;

  /** @param {ServiceWorker | null} worker */
  const keepThisPage = (worker) => {
    worker?.postMessage({ type: "KEEP_PAGE", path: window.location.pathname });
  };

  const register = async () => {
    try {
      const registration = await navigator.serviceWorker.register(serviceWorkerUrl);
      if (registration.waiting) {
        // An update is ready. This page is already the new one, so nothing needs to load again.
        navigator.serviceWorker.addEventListener(
          "controllerchange",
          () => keepThisPage(navigator.serviceWorker.controller),
          { once: true }
        );
        registration.waiting.postMessage({ type: "SKIP_WAITING" });
        return;
      }

      keepThisPage((await navigator.serviceWorker.ready).active);
      await registration.update();
    } catch {
      // The site works without it.
    }
  };

  // This script can arrive after the page has finished loading, when "load" won't come again.
  if (document.readyState === "complete") void register();
  else window.addEventListener("load", register, { once: true });
})();
