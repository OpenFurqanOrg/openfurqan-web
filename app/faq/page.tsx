import Link from "next/link";
import type { Metadata } from "next";
import { SHARE_IMAGE } from "../lib/seoText";

const FAQ_ITEMS = [
  // General
  {
    category: "General",
    question: "What is OpenFurqan?",
    answer:
      "OpenFurqan is a free web app for reading, studying, memorizing, listening to, and sharing the Quran. It combines a clean reader with a deep Study Mode — 160+ translations, 16 reciters, Surah/Juz/Page views, ayah image sharing, local Quran search, Anki-style spaced repetition memorization, word-by-word Arabic analysis, Tajweed colors, 49 Tafsir editions, and reading statistics. No account, no ads, no payment."
  },
  {
    question: "Is OpenFurqan free?",
    answer:
      "Yes. There are no ads, no subscription and no account. The project is independently developed and open source, and it will always be free."
  },
  {
    question: "Can I read the Quran without signing in?",
    answer:
      "Yes. There is no account and no sign-up. Open openfurqan.com and start reading. Your notes, progress, and recitation recordings stay on your device and are not uploaded to our servers."
  },
  {
    question: "Is OpenFurqan a good alternative to Quran.com?",
    answer:
      "OpenFurqan isn't meant to replace Quran.com. It puts study tools in one place: search, flashcards for memorizing, Tajweed colors, word roots, Tafsir and sharing. Both are free."
  },
  // Reading & Translations
  {
    category: "Reading & Translations",
    question: "How do I read the Quran on OpenFurqan?",
    answer:
      "Visit openfurqan.com, select a surah from the sidebar list or search by name or number. The Arabic text appears with your selected translation below each ayah. You can navigate between ayahs using arrow keys, J/K keys, or by scrolling. In Study Mode, you can also read by Juz or by page."
  },
  {
    question: "What are the Surah, Juz, and Page views?",
    answer:
      "Study Mode offers three reading scopes: Surah view (read one surah at a time), Juz view (read by juz/para with navigation between all 30 juz), and Page view (read by mushaf page with navigation across all 604 pages). Switch between them from the Study tab in the study panel. Juz and Page views support swipe navigation on mobile."
  },
  {
    question: "How do I change or add translations?",
    answer:
      "Click the Settings gear icon in the topbar, go to the Display tab, and select translation chips to enable or disable them. Multiple translations can be shown side by side. 160+ translations are available in over 90 languages, including English, Bangla, Urdu, Hindi, Turkish, French, German, and Spanish."
  },
  {
    question: "How do I compare translations and Tafsir for one ayah?",
    answer:
      "Click the compare icon on an ayah card in the reader. You see its translations together, and you can open its Tafsir from there."
  },
  {
    question: "Which translations are available?",
    answer:
      "English: Sahih International, Arberry, Pickthall, Yusuf Ali, Taqi Usmani, Haleem, Al-Hilali & Khan, Maarif-ul-Quran, Ahmed Raza. Bangla: Muhiuddin Khan, Zohurul Hoque. Urdu: Kanz al-Iman, Bayan-ul-Quran. Plus Hindi, Turkish, French, German, Spanish, and more: over 90 languages in all."
  },
  {
    question: "Which Bangla and Urdu translations are available?",
    answer:
      "Bangla: Muhiuddin Khan and Zohurul Hoque. Urdu: Kanz al-Iman and Bayan-ul-Quran. Select them from the Settings panel under the Display tab. You can show multiple translations at the same time."
  },
  // Audio
  {
    category: "Audio",
    question: "How do I listen to audio recitation?",
    answer:
      "Click the play button on any ayah or press P or Space on your keyboard. Audio plays continuously through the surah. To change the reciter, open Settings, go to the Audio tab, and select from 16 reciters. Playback speed is adjustable from the Tools tab in Study Mode."
  },
  {
    question: "Which reciters are available?",
    answer:
      "Mishary Rashid Alafasy, Abdurrahman As-Sudais, Saud Ash-Shuraym, Abu Bakr Ash-Shaatree, Maher Al-Muaiqly, Hani Rifai, Abdul Basit (Murattal), Abdul Basit (Mujawwad), Mahmoud Khalil Al-Husary, Al-Husary (Muallim), Mohamed Siddiq Al-Minshawi, Saad Al-Ghamdi, Ahmed ibn Ali al-Ajmy, Abdullah Ali Jabir, Khalifah Al Tunaiji, and Yasser Ad-Dussary."
  },
  {
    question: "Can I listen to Quran recitation with translation?",
    answer:
      "Yes. Enable a translation from Settings, then play any ayah. The audio recitation plays while the Arabic text and your selected translation are both visible on screen. You can show multiple translations side by side while listening."
  },
  {
    question: "Does OpenFurqan highlight Arabic words while audio plays?",
    answer:
      "Yes, with Alafasy and Al-Husary. The word being recited is highlighted as you listen."
  },
  {
    question: "Can I record and save my own recitation?",
    answer:
      "Yes. In Study Mode, open the Notes tab and use Recitation Notes to record your own recitation, preview it, save it, replay it, download it, or delete it later. Your recitation recordings stay on your device and are not uploaded to our servers. Microphone permission is requested only when you tap Start recording."
  },
  // Memorization
  {
    category: "Memorization",
    question: "How does the Anki-style memorization work?",
    answer:
      "You review flashcards of ayahs and rate how well you remembered each one: Again, Hard, Good, or Easy. Cards you find hard come back sooner, and cards you know well come back later. This is called spaced repetition, and Anki works the same way."
  },
  {
    question: "How do I start a memorization session?",
    answer:
      "Click the Memorization tab in the Study rail or navigate to the Memorization page. Choose your scope (Surah or Juz), select the specific surah or juz number, choose an ayah or word-by-word meaning card mode, and start your session. Cards show the prompt first, then you reveal the answer and rate your recall."
  },
  {
    question: "Can I memorize word-by-word meanings?",
    answer:
      "Yes. Choose word cards when you start a session. Each card shows one Arabic word with its meaning, the ayah it comes from and, where available, its audio."
  },
  {
    question: "What do the memorization card ratings mean?",
    answer:
      "Again: you forgot the ayah, so it comes back soon. Hard: you remembered it with difficulty, so it comes back a little later. Good: you remembered it, so it comes back at the usual time. Easy: you remembered it at once, so it comes back much later."
  },
  {
    question: "Does memorization have audio autoplay?",
    answer:
      "Yes. When a memorization card appears, the audio recitation plays automatically so you can hear the ayah as you study. You can mute/unmute this feature using the speaker icon in the session header."
  },
  {
    question: "Can I share my memorization results?",
    answer:
      "Yes. After completing a memorization session, a share button appears showing your scope, cards reviewed, accuracy percentage, time spent, and streak. It uses your device's native share feature or copies to clipboard."
  },
  {
    question: "Can I use OpenFurqan for Hifz?",
    answer:
      "Yes. OpenFurqan offers two memorization methods: Anki-style spaced repetition flashcards that schedule reviews based on your recall, and a Hifz repetition mode where you select an ayah range, set loop count, and practice with audio. Both track your progress across surahs."
  },
  // Study & Learning
  {
    category: "Study & Learning",
    question: "Does OpenFurqan have Tafsir?",
    answer:
      "Yes. OpenFurqan includes 49 Tafsir editions in 22 languages, among them Ibn Kathir, Maarif-ul-Quran, Maududi, and Al-Jalalayn in English, al-Tabari and al-Qurtubi in Arabic, and others in Bangla, Urdu, Hindi, French, Indonesian, and Turkish. Open the Tafsir tab in Study Mode to load commentary for any ayah on demand."
  },
  {
    question: "How do I use word-by-word mode?",
    answer:
      "Press W on your keyboard or enable Word by Word from the Tools tab in Study Mode. Each Arabic word shows its individual meaning. Click any word to see its root, lemma, part-of-speech, and hear its pronunciation."
  },
  {
    question: "How do I enable Tajweed colors?",
    answer:
      "Toggle Tajweed Colors from the Tools tab in Study Mode. 16 pronunciation rules are color-coded including ikhfaa, idgham, ghunnah, qalqalah, madd (4 types), and more. When enabled, a Tajweed Color Key legend appears showing what each color means."
  },
  {
    question: "How do I use Study Mode?",
    answer:
      "Click the Study Mode button in the topbar or press F on your keyboard. This opens the study workspace with rail tabs for Study, Tools, Memorize, Search, and Notes. Tafsir opens from an ayah card when you need commentary. You can read in Surah, Juz, or Page view."
  },
  {
    question: "How do I bookmark ayahs?",
    answer:
      "In Study Mode, click the bookmark icon on any ayah. Access all your bookmarks from the Study tab in the study panel. They are in the order of the Quran and stay in your browser."
  },
  {
    question: "How do I take notes on ayahs?",
    answer:
      "In Study Mode, click the notes icon on any ayah to write personal notes. Notes save as you type and stay in your browser. You can also access all your notes from the Notes tab in the study panel."
  },
  {
    question: "How do I create a reading plan?",
    answer:
      "In the Study tab of the study panel, configure your reading plan: set a start surah, start ayah, ayahs per day, and start date. The plan shows your daily reading target, tracks your progress, and lets you jump directly to today's assigned reading."
  },
  {
    question: "How do I read Tafsir?",
    answer:
      "Click the Tafsir icon on an ayah card in Study Mode. Choose from 12 editions, among them Maarif-ul-Quran, Maududi, Al-Jalalayn, Ibn Abbas, and Kashf Al-Asrar. Tafsir loads on-demand for the selected ayah without losing your place."
  },
  {
    question: "How do I use the Lexicon?",
    answer:
      "Click the Study Mode button to enter Study Mode. In the study page, click on any Arabic word in an ayah card. Word Details opens with the word meaning, root, and word audio. From there you can open Root Details or Lane's Lexicon to see root meaning, forms, statistics, Surah breakdown, and Quran occurrences."
  },
  {
    question: "How do I use the advanced search in Study Mode?",
    answer:
      "Open the Search tab in the study panel. You can search Arabic text, English translation, transliteration, word meanings, roots, lemmas, and surah names. Results show the match type and ayah reference. Click a result to jump directly to that ayah, or open Root Details directly from root-match results."
  },
  // Study Tools Tab
  {
    category: "Study Tools",
    question: "What options are available in the Tools tab?",
    answer:
      "The Tools tab in Study Mode includes: Memorize Mode (mark ayahs as you memorize), Show Translation (keep translation visible under each ayah), Show Transliteration (display transliteration in Study Mode), Dim Other Ayahs (highlight the focused ayah), Auto-scroll on Play (follow recitation as ayahs advance), Tajweed Colors (show color-coded pronunciation highlights with a legend), Word by Word (enable word chips and word-level audio), and Mushaf View (laid out like a printed page). It also has sliders for Arabic text size, translation text size, and playback speed. You can choose between Uthmani and Naskh script, select your Arabic font, and pick your preferred reciter from 16 options."
  },
  {
    question: "How do I share an ayah as an image?",
    answer:
      "Click the share icon on an ayah card, then choose Share as Image. The preview lets you choose a background palette, adjust Arabic and English text sizes, save the image, or share it from your device. Text sharing uses canonical ayah links such as openfurqan.com/surah/yusuf/53."
  },
  {
    question: "What is Mushaf View?",
    answer:
      "Mushaf View lays the text out like a page of a printed Quran (mushaf). Turn it on from the Tools tab in Study Mode."
  },
  {
    question: "What does Dim Other Ayahs do?",
    answer:
      "When enabled from the Tools tab, Dim Other Ayahs highlights the currently focused ayah while dimming surrounding ayahs. It helps you keep to one ayah at a time."
  },
  {
    question: "What does Auto-scroll on Play do?",
    answer:
      "When enabled from the Tools tab, the page automatically scrolls to follow the audio recitation as it advances through the ayahs, so you can read along without manually scrolling."
  },
  // Prayer & Settings
  {
    category: "Prayer & Settings",
    question: "How do I check prayer times?",
    answer:
      "Click the prayer times icon (clock) in the topbar. Set your country and city in Settings, go to the Prayer tab. Choose your calculation method and madhab (Hanafi or Shafi). 31+ countries and 11+ calculation methods are supported. The next prayer time is shown at a glance."
  },
  {
    question: "How do I change the theme?",
    answer:
      "Click the theme switcher icon in the topbar. Choose from 7 themes: Dark, Indigo, Parchment, Black & White, Dark B&W, Mist, and Sky."
  },
  {
    question: "How do I customize text size and fonts?",
    answer:
      "Open the Tools tab in Study Mode. Adjust Arabic text size and translation text size with sliders. Choose from 4 Arabic fonts: Scheherazade New (default), KFGQPC Uthmanic Hafs, KFGQPC Hafs Smart, and Uthman Taha Naskh. You can also switch between Uthmani and Naskh script styles."
  },
  {
    question: "What keyboard shortcuts are available?",
    answer:
      "Press ? to see all shortcuts. J/K or arrow keys for next/previous ayah, P or Space for play/pause audio, W for word-by-word mode, F for study/focus mode, / to open search, and Esc to close dialogs or modals."
  },
  // Technical
  {
    category: "Technical",
    question: "How do I search the Quran?",
    answer:
      "Press / on your keyboard or open the Search tab in Study Mode. Search by Arabic text, English translation, transliteration, word meaning, root, lemma, or surah name. Results show matching ayahs with the surah name, ayah number, page/juz context, and match type. Click any result to jump to that verse."
  },
  {
    question: "Does OpenFurqan work offline?",
    answer:
      "Partly. The reader opens without internet, with the surahs you have opened before in the same browser. Recitations and search need internet. You can also add the site to your home screen."
  },
  {
    question: "Does OpenFurqan save my reading progress?",
    answer:
      "Yes. Your place is saved in each surah, juz, and page, and you continue from there when you return. You can also see the ayahs you read each day, the minutes you spent, and your current and longest streaks."
  },
  {
    question: "How can I report issues or contribute?",
    answer:
      "OpenFurqan is open source, on GitHub at github.com/OpenFurqanOrg. You can report a problem, suggest a feature or contribute there."
  },
  // Privacy & Data
  {
    category: "Privacy & Data",
    question: "Where is my data stored?",
    answer:
      "In your browser, on your device. This covers bookmarks, notes, recitation recordings, reading progress, memorization history and preferences. None of it is uploaded to our servers."
  },
  {
    question: "Does OpenFurqan collect personal data?",
    answer:
      "No. OpenFurqan does not collect any personal data. There are no accounts, no tracking pixels, and no analytics cookies. The website only counts visits and measures page speed, anonymously, and everything you save stays on your device."
  },
  {
    question: "Do bookmarks and notes stay on my device?",
    answer:
      "Yes. Bookmarks, notes, recitation recordings, and other saved data stay on your device and are not uploaded to our servers. Clearing your browser data removes them, and some browsers clear a site you haven't opened for a while. To keep them, open Settings and choose Save a copy. The same place restores it, also in another browser."
  },
  {
    question: "Where does OpenFurqan get its Quran text and translations?",
    answer:
      "The Quran text, translations, recitations and word data come from established Islamic and academic sources, and are checked before they are added."
  }
];

export const metadata: Metadata = {
  title: "FAQ — How to Use Every Feature",
  description:
    "Answers about OpenFurqan: how to use translations, reciters, tafsir, word-by-word meanings, Tajweed colors, Study Mode, search and memorization.",
  alternates: {
    canonical: "/faq"
  },
  openGraph: {
    title: "FAQ — OpenFurqan Quran Reader",
    description:
      "How to use OpenFurqan: translations, 16 reciters, tafsir, word-by-word meanings, Tajweed colors, search and memorization.",
    url: "https://openfurqan.com/faq",
    siteName: "OpenFurqan",
    type: "website",
    images: [SHARE_IMAGE]
  },
  twitter: {
    card: "summary_large_image",
    title: "FAQ — OpenFurqan Quran Reader",
    description:
      "How to use OpenFurqan: translations, 16 reciters, tafsir, word-by-word meanings, Tajweed colors, search and memorization."
  }
};

export default function FaqPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer
      }
    }))
  };

  let currentCategory = "";

  return (
    <div className="seo-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <div className="seo-container">
        <header className="seo-header">
          <h1 className="seo-english-title">Frequently Asked Questions</h1>
          <p className="seo-translation">
            How to use OpenFurqan
          </p>
        </header>

        <section className="info-section">
          {FAQ_ITEMS.map((item, i) => {
            const showCategory = item.category && item.category !== currentCategory;
            if (item.category) currentCategory = item.category;
            return (
              <div key={i}>
                {showCategory && (
                  <h2 className="faq-category">{item.category}</h2>
                )}
                <details className="faq-item">
                  <summary className="faq-question">
                    <svg className="faq-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                    {item.question}
                  </summary>
                  <p className="faq-answer">{item.answer}</p>
                </details>
              </div>
            );
          })}
        </section>
        <div className="seo-cta-section">
          <Link href="/" className="seo-cta">
            Start Reading the Quran &rarr;
          </Link>
        </div>
        <nav className="info-nav">
          <Link href="/">Home</Link>
          <Link href="/about">About</Link>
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
