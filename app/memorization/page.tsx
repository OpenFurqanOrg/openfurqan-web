import type { Metadata } from "next";
import MemorizationApp from "../components/memorization/MemorizationApp";
import { SHARE_IMAGE } from "../lib/seoText";

const TITLE = "Quran Memorization (Hifz) with Flashcards";
const DESCRIPTION =
  "Memorize the Quran with flashcards that return just when you need them. Practice by surah, juz or page, with audio and word-by-word meanings. Free, no account.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/memorization"
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://openfurqan.com/memorization",
    siteName: "OpenFurqan",
    type: "website",
    images: [SHARE_IMAGE]
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION
  }
};

export default function MemorizationPage() {
  return <MemorizationApp />;
}
