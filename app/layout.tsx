import "./styles/index.css";
import Script from "next/script";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import AppBanner from "./components/common/AppBanner";
import { appBannerInitScript } from "./lib/appBanner";
import { DEFAULT_LOCALE } from "./lib/locales";
import { TRANSLATION_FEATURE } from "./lib/translations";

const DESCRIPTION =
  "Read the Quran online for free, with translations, tafsir, color-coded Tajweed, word-by-word meanings, 16 reciters and memorization. No ads, no account.";

export const metadata: Metadata = {
  title: {
    default: "OpenFurqan — Free Quran Reader & Study App",
    template: "%s | OpenFurqan"
  },
  description: DESCRIPTION,
  metadataBase: new URL("https://openfurqan.com"),
  alternates: {
    canonical: "/"
  },
  keywords: [
    "Quran", "Quran online", "read Quran", "Quran English translation",
    "Quran reader", "OpenFurqan", "Sahih International", "Yusuf Ali",
    "Pickthall", "Arberry", "Taqi Usmani", "word by word Quran",
    "Quran audio", "Quran recitation", "Islamic",
    "কুরআন", "কোরআন", "বাংলা অনুবাদ", "Quran Bangla translation",
    "Quran Bengali", "قرآن", "اردو ترجمہ", "Quran Urdu translation",
    "Bayan-ul-Quran", "Muhiuddin Khan"
  ],
  authors: [{ name: "OpenFurqan", url: "https://openfurqan.com" }],
  creator: "OpenFurqan",
  publisher: "OpenFurqan",
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: ["ar"],
    url: "https://openfurqan.com/",
    siteName: "OpenFurqan",
    title: "OpenFurqan — Free Quran Reader & Study App",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "OpenFurqan — Free Quran Reader & Study App",
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1
    }
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "OpenFurqan"
  },
  formatDetection: {
    telephone: false
  },
  other: {
    google: "notranslate"
  },
  icons: {
    icon: [
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" }
    ],
    shortcut: [{ url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" }],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }
    ]
  },
  category: "education"
};

export const viewport: Viewport = {
  themeColor: "#0e1418",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5
};

type RootLayoutProps = {
  children: ReactNode;
};

// Must not read request headers or cookies: that would force every page to
// render per request instead of being prerendered at build time.
export default function RootLayout({ children }: RootLayoutProps) {
  const serviceWorkerVersion = process.env.NEXT_PUBLIC_APP_VERSION
    || process.env.VERCEL_GIT_COMMIT_SHA
    || process.env.VERCEL_DEPLOYMENT_ID
    || process.env.GITHUB_SHA
    || process.env.SOURCE_VERSION
    || "dev";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://openfurqan.com/#website",
        name: "OpenFurqan",
        alternateName: ["Open Furqan", "openfurqan.com"],
        url: "https://openfurqan.com/",
        publisher: { "@id": "https://openfurqan.com/#organization" }
      },
      {
        "@type": "Organization",
        "@id": "https://openfurqan.com/#organization",
        name: "OpenFurqan",
        url: "https://openfurqan.com/",
        logo: "https://openfurqan.com/icons/openfurqan-app-v6-512.png",
        sameAs: [
          "https://github.com/OpenFurqanOrg",
          "https://play.google.com/store/apps/details?id=com.openfurqan.app"
        ]
      },
      {
        "@type": "WebApplication",
        name: "OpenFurqan",
        url: "https://openfurqan.com",
        description: DESCRIPTION,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Any",
        inLanguage: ["ar", "en", "bn", "ur"],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD"
        },
        featureList: [
          TRANSLATION_FEATURE,
          "16 audio reciters with adjustable playback speed",
          "Word-by-word Arabic analysis with roots and morphology",
          "16 color-coded Tajweed pronunciation rules",
          "12 Tafsir editions",
          "Study Mode with bookmarks, notes, and reading plans",
          "Hifz memorization mode with configurable repetition loops",
          "Arabic root lexicon with Lane's Lexicon definitions",
          "Reading statistics and streak tracking",
          "Surah, Juz, and Mushaf page reading modes",
          "7 visual themes",
          "Offline support as a Progressive Web App",
          "Customizable Arabic fonts and text sizes"
        ]
      }
    ]
  };

  return (
    <html lang={DEFAULT_LOCALE} translate="no" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        <link rel="preconnect" href="https://verses.quran.foundation" crossOrigin="" />
        <link rel="icon" href="/favicon.ico" sizes="48x48" />
        <link rel="icon" href="/favicon-96x96.png" sizes="96x96" type="image/png" />
        <link rel="icon" href="/favicon-48x48.png" sizes="48x48" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
        <Script src="/theme-init.js" strategy="beforeInteractive" />
        <script dangerouslySetInnerHTML={{ __html: appBannerInitScript }} />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AppBanner />
        {children}
        <Analytics />
        <SpeedInsights />
        {process.env.NODE_ENV === "production" && (
          <Script
            src={`/sw-register.js?v=${encodeURIComponent(serviceWorkerVersion)}`}
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
