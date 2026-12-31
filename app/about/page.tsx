import Link from "next/link";
import type { Metadata } from "next";
import { SHARE_IMAGE } from "../lib/seoText";
import { TRANSLATION_FEATURE } from "../lib/translations";

export const metadata: Metadata = {
  title: "About — Free, Open-Source Quran Reader",
  description:
    "OpenFurqan is a free, open-source Quran reader with 160+ translations, 16 reciters, 12 tafsirs, word-by-word meanings, a root lexicon and memorization.",
  alternates: {
    canonical: "/about"
  },
  openGraph: {
    title: "About OpenFurqan — Free Open-Source Quran Reader",
    description:
      "A free, open-source Quran reader with 160+ translations, 16 reciters, 12 tafsirs, word-by-word meanings, Tajweed colors, search and memorization.",
    url: "https://openfurqan.com/about",
    siteName: "OpenFurqan",
    type: "website",
    images: [SHARE_IMAGE]
  },
  twitter: {
    card: "summary_large_image",
    title: "About OpenFurqan — Free Open-Source Quran Reader",
    description:
      "A free, open-source Quran reader with 160+ translations, 16 reciters, 12 tafsirs, word-by-word meanings, Tajweed colors, search and memorization."
  }
};

export default function AboutPage() {
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "OpenFurqan",
    url: "https://openfurqan.com",
    description:
      "OpenFurqan is a free, open-source Quran reader with translations, recitation, tafsir and study tools."
  };

  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "OpenFurqan",
    url: "https://openfurqan.com",
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD"
    },
    description:
      "A free, open-source Quran reader with 160+ translations, 16 reciters, 12 tafsirs, word-by-word meanings, Tajweed colors, search and memorization.",
    featureList: [
      TRANSLATION_FEATURE,
      "16 audio reciters with adjustable playback speed",
      "Word-synced audio highlighting for supported reciters",
      "Recitation notes: record, replay, download and delete your own recitation",
      "Surah, Juz, and Page views",
      "Compare translations of an ayah",
      "Share an ayah as an image",
      "Spaced repetition flashcards for memorization, in the style of Anki",
      "Flashcards for word meanings",
      "Root and grammar of each Arabic word",
      "16 color-coded Tajweed pronunciation rules",
      "Study Mode with bookmarks, notes, reading plans, search, and memorization",
      "Hifz mode with repetition loops",
      "12 Tafsir editions",
      "Quran search by Arabic, translation, transliteration, word meaning, root, lemma, and surah name",
      "Arabic root lexicon with Lane's Lexicon definitions",
      "Reading statistics and streaks",
      "Your place is saved in each surah, juz, and page",
      "7 themes",
      "Keyboard shortcuts",
      "Surahs you have opened can be read without internet",
      "4 Arabic fonts and adjustable text sizes"
    ],
    inLanguage: ["ar", "en", "bn", "ur"]
  };

  return (
    <div className="seo-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }}
      />

      <div className="seo-container">
        <header className="seo-header">
          <h1 className="seo-english-title">About OpenFurqan</h1>
          <p className="seo-translation">
            Read, study, memorize and listen in one free Quran app
          </p>
        </header>
        <section className="info-section">
          <h2 className="info-section-title">What is OpenFurqan</h2>
          <p className="info-text">
            OpenFurqan is a free, open-source website for reading and studying the Quran. It has 160+
            translations, 16 reciters, 12 Tafsir editions, word-by-word meanings, Tajweed colors,
            search, and flashcards for memorizing. There is no account, no ads and nothing to pay.
            Open it and read.
          </p>
        </section>

        <section className="info-section">
          <h2 className="info-section-title">Why OpenFurqan Exists</h2>
          <p className="info-text">
            On most Quran websites you read the text and a translation. To look up a word&#39;s root
            you open another tab. To memorize you install another app. For Tafsir you go to another
            website.
          </p>
          <p className="info-text">
            OpenFurqan puts these in one place. Tap a word to see its root in Lane&#39;s Lexicon.
            Compare translations of an ayah. Open its Tafsir without losing your place. Review what
            you have memorized. Share an ayah as an image.
          </p>
          <p className="info-text">
            It is independently developed, and it will always be free and open source.
          </p>
        </section>

        <section className="info-section">
          <h2 className="info-section-title">What Makes OpenFurqan Different</h2>
          <ul className="info-audience-list">
            <li><strong>No account.</strong> Your notes, progress and recordings stay on your device and are not uploaded to our servers.</li>
            <li><strong>No ads.</strong> No banners from advertisers, no pop-ups, no sponsored content.</li>
            <li><strong>Reading and study together.</strong> Move between the reader and Study Mode without leaving the page.</li>
            <li><strong>Compare from the ayah.</strong> Open the translations of an ayah side by side, then its Tafsir.</li>
            <li><strong>Share an ayah.</strong> Send it as text or as an image, with your choice of background and text size.</li>
            <li><strong>Record your recitation.</strong> Replay it, download it or delete it from the Notes tab.</li>
            <li><strong>Memorize with flashcards.</strong> You say how well you remembered an ayah, and that decides when it comes back.</li>
            <li><strong>Study each word.</strong> See its meaning, root, grammar and Lane&#39;s Lexicon entry, hear it, and find where else it appears in the Quran.</li>
            <li><strong>Search the Quran.</strong> Search Arabic text, translations, transliteration, word meanings, roots, lemmas and surah names.</li>
            <li><strong>Three ways to read.</strong> By Surah, by Juz (all 30) or by Mushaf page (all 604).</li>
            <li><strong>Read without internet.</strong> The surahs you have opened stay readable offline. You can also add the site to your home screen.</li>
          </ul>
        </section>

        <section className="info-section">
          <h2 className="info-section-title">Who Should Use OpenFurqan</h2>
          <ul className="info-audience-list">
            <li>Anyone who wants to read the Quran online in a calm, simple page</li>
            <li>Students learning Quranic Arabic through words and their roots</li>
            <li>Anyone memorizing the Quran (Hifz), with flashcards or by repeating the audio</li>
            <li>Readers who follow the Juz or the Mushaf page</li>
            <li>Anyone comparing translations, in one language or several</li>
            <li>Anyone who wants to share an ayah as an image, with a link to it</li>
            <li>Teachers who need a free tool for their students, with no accounts to manage</li>
          </ul>
        </section>

        <section className="info-section">
          <h2 className="info-section-title">Features</h2>
          <div className="info-feature-grid">
            <div className="info-feature-item">
              <h3 className="info-feature-title">160+ Translations</h3>
              <p className="info-feature-desc">
                English: Sahih International, Arberry, Pickthall, Yusuf Ali, Taqi Usmani, Haleem,
                Al-Hilali &amp; Khan, Maarif-ul-Quran, Ahmed Raza. Bangla: Muhiuddin Khan,
                Zohurul Hoque. Urdu: Kanz al-Iman, Bayan-ul-Quran. Also Hindi, Turkish, French,
                German, Spanish and more: over 90 languages in all. Show several at once.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">Translation Compare</h3>
              <p className="info-feature-desc">
                Tap the compare icon on an ayah to see its translations together, then open its
                Tafsir from the same place.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">16 Audio Reciters</h3>
              <p className="info-feature-desc">
                Alafasy, As-Sudais, Ash-Shuraym, Ash-Shaatree, Al-Muaiqly, Hani Rifai, Abdul Basit
                (Murattal &amp; Mujawwad), Al-Husary (Standard &amp; Muallim), Al-Minshawi,
                Al-Ghamdi, al-Ajmy, Ali Jabir, Al Tunaiji, and Ad-Dussary. Play a whole surah and
                change the speed. With Alafasy and Al-Husary, each word lights up as it is recited.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">Recitation Notes</h3>
              <p className="info-feature-desc">
                Record your own recitation in the Notes tab, listen to it, and keep it, download it
                or delete it. Recordings stay on your device and are not uploaded to our servers.
                Your browser asks for the microphone only when you start recording.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">Surah, Juz &amp; Page Views</h3>
              <p className="info-feature-desc">
                Read by Surah, by Juz (all 30) or by Mushaf page (all 604). On a phone, swipe to
                move between juz and pages.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">Anki-Style Memorization</h3>
              <p className="info-feature-desc">
                Flashcards for ayahs and for word meanings. Rate how well you remembered (Again,
                Hard, Good or Easy), and the card comes back when it is due. Cards can play the
                recitation, and each session ends with your results.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">Hifz Repetition Mode</h3>
              <p className="info-feature-desc">
                Choose a range of ayahs and how many times to repeat it, and recite along with the
                audio. Mark the ayahs you have memorized to follow your progress in each surah.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">Word-by-Word &amp; Lexicon</h3>
              <p className="info-feature-desc">
                Tap a word for its meaning, root, lemma, part of speech and audio. From there, open
                the root to see its entry in Lane&#39;s Lexicon, its forms, and where it appears in the
                Quran.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">16 Tajweed Rules</h3>
              <p className="info-feature-desc">
                Colors for the rules of recitation, including ikhfaa, idgham, ghunnah, qalqalah, four
                types of madd, hamzat al-wasl, laam shamsiyah/qamariyah, iqlab and silent letters.
                A key shows what each color means.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">12 Tafsir Editions</h3>
              <p className="info-feature-desc">
                Maarif-ul-Quran, Maududi, Al-Jalalayn, Ibn Abbas, Kashf Al-Asrar, Asbab Al-Nuzul and
                more in English, with editions in Bangla, Urdu and Hindi. Open it from any ayah.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">Study Mode</h3>
              <p className="info-feature-desc">
                Bookmarks, notes on each ayah, reading plans with a daily goal, reading statistics,
                search and memorization, next to the text.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">Quran Search</h3>
              <p className="info-feature-desc">
                Search Arabic text, translations, transliteration, word meanings, roots, lemmas and
                surah names. When a root matches, you can open its details from the results.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">Share Ayahs as Images</h3>
              <p className="info-feature-desc">
                Make an image of an ayah with its translation and reference. Choose the background
                and the text sizes, then save it or share it. Shared text carries a link to the ayah,
                like /surah/yusuf/53.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">Reading Progress</h3>
              <p className="info-feature-desc">
                Your place is saved in each surah, juz and page. You can also see how many ayahs you
                read each day, the time you spent, and your current and longest streaks.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">Prayer Times</h3>
              <p className="info-feature-desc">
                Prayer times for 31+ countries with 11+ calculation methods, for the Hanafi and Shafi
                madhabs.
              </p>
            </div>
            <div className="info-feature-item">
              <h3 className="info-feature-title">Customization</h3>
              <p className="info-feature-desc">
                7 themes (Dark, Indigo, Parchment, Black &amp; White, Dark B&amp;W, Mist and Sky), 4
                Arabic fonts with Scheherazade New as the default, Uthmani or Naskh script, text
                sizes, and keyboard shortcuts.
              </p>
            </div>
          </div>
        </section>

        <section className="info-section">
          <h2 className="info-section-title">Data Sources</h2>
          <p className="info-text">
            The Quran text, translations, recitations and word data come from established Islamic and
            academic sources, and are checked before they are added. If you find a mistake, please
            report it.
          </p>
        </section>

        <section className="info-section">
          <h2 className="info-section-title">Privacy</h2>
          <p className="info-text">
            There are no accounts, no tracking pixels and no analytics cookies. The website only counts
            visits and measures page speed, anonymously. Your bookmarks, notes, recordings and progress
            stay on your device. Clearing your browser data removes them, so save a copy in Settings if
            you want to keep them. <Link href="/privacy">Read the privacy policy</Link>.
          </p>
        </section>

        <section className="info-section">
          <h2 className="info-section-title">Open Source</h2>
          <p className="info-text">
            OpenFurqan is open source and independently developed. Contributions, feedback and reports
            of problems are welcome.
          </p>
        </section>

        <div className="seo-cta-section">
          <Link href="/" className="seo-cta">
            Start Reading the Quran &rarr;
          </Link>
        </div>
        <nav className="info-nav">
          <Link href="/">Home</Link>
          <Link href="/faq">FAQ</Link>
          <Link href="/memorization">Memorization</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>

        <footer className="seo-footer">
          <p>
            <Link href="/">OpenFurqan</Link>: read the Quran with translations, audio and study
            tools.
          </p>
        </footer>
      </div>
    </div>
  );
}
