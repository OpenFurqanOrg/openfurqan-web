import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      // The reader fetches the ayahs it shows, so search engines need them to see the home page.
      allow: ["/", "/api/surah/"],
      disallow: ["/api/", "/*?surah=", "/*?ayah=", "/*?surah=*&ayah="]
    },
    sitemap: "https://openfurqan.com/sitemap.xml"
  };
}
