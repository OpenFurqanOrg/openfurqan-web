(() => {
  // The home page arrives with the first surah's heading. It stays hidden where something else opens.
  if (location.pathname === "/") {
    /** @param {string} key */
    const stored = (key) => {
      try {
        return JSON.parse(localStorage.getItem(key) ?? "null");
      } catch {
        return null;
      }
    };
    const opensElsewhere = /[?&](surah|juz|page)=/.test(location.search)
      || (stored("quran_last_read")?.surah ?? 1) !== 1
      || (stored("reader_scope_mode") ?? "surah") !== "surah";
    if (opensElsewhere) document.documentElement.dataset.opens = "elsewhere";
  }
  // The browser's own bar takes the theme's background. Pages with a design of their own keep theirs.
  if (location.pathname !== "/app") {
    const syncBrowserBar = () => {
      if (document.querySelector(".seo-page")) return;
      const color = getComputedStyle(document.documentElement).getPropertyValue("--bg-deep").trim();
      if (color) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
    };
    document.addEventListener("DOMContentLoaded", syncBrowserBar);
    new MutationObserver(syncBrowserBar).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  }
  try {
    const defaultTheme = "dark";
    const validThemes = new Set(["dark", "indigo", "light", "bw", "bw-dark", "mist", "sky"]);
    const raw = localStorage.getItem("quran_theme");
    const theme = raw ? JSON.parse(raw) : null;
    const normalizedTheme = theme === "ocean" ? "mist" : theme;
    if (validThemes.has(normalizedTheme)) {
      if (normalizedTheme !== theme) {
        localStorage.setItem("quran_theme", JSON.stringify(normalizedTheme));
      }
      document.documentElement.dataset.theme = normalizedTheme;
      return;
    }
    const isMobileView = window.matchMedia?.("(max-width: 1100px)")?.matches;
    if (isMobileView) {
      document.documentElement.dataset.theme = defaultTheme;
      return;
    }
    document.documentElement.dataset.theme = window.matchMedia("(prefers-color-scheme:light)").matches
      ? "light"
      : defaultTheme;
  } catch {
    document.documentElement.dataset.theme = "dark";
  }
})();
