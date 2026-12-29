// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

// A font from another server fails once the service worker is active, and phones then show boxes for the Quran's letters.
describe("fonts", () => {
  it("come from this site, and every file is there", () => {
    const faces = read("app/styles/base.css").match(/@font-face\s*{[^}]*}/g);
    const urls = faces.flatMap(face => [...face.matchAll(/url\("([^"]+)"\)/g)].map(match => match[1]));

    expect(urls).toHaveLength(faces.length);
    for (const url of urls) {
      expect(url).toMatch(/^\/fonts\/[\w-]+\.woff2$/);
      expect(existsSync(new URL(`../public${url}`, import.meta.url))).toBe(true);
    }
  });

  it("are preloaded from the address the styles use", () => {
    const styles = read("app/styles/base.css");
    for (const page of ["app/surah/[slug]/page.tsx", "app/surah/[slug]/[ayah]/page.tsx"]) {
      const [, href] = read(page).match(/rel="preload" href="([^"]+\.woff2)"/);
      expect(styles).toContain(`url("${href}")`);
    }
  });
});
