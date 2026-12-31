import { readFileSync } from "node:fs";

export const DATA_ORIGIN = "https://data.openfurqan.com/";

// Keep public edition IDs stable. These source variants preserve the web's editions.
export const LEGACY_TRANSLATIONS = {
  "bayan-ul-quran": "bayan-ul-quran",
  "bengali-mokhtasar": "bengali-mokhtasar",
  "bn-bengali": "bn-bengali",
  "bn-hoque": "bn-hoque",
  "bn-tafsir-ahsanul-bayaan": "bn-tafsir-ahsanul-bayaan",
  "de-bubenheim": "de-bubenheim-android",
  "en-ahmedraza": "en-ahmedraza",
  "en-arberry": "en-arberry",
  "en-haleem": "en-haleem-android",
  "en-maarif-ul-quran": "en-maarif-ul-quran",
  "en-maududi": "en-maududi-android",
  "en-muhsin-khan": "en-muhsin-khan-android",
  "en-pickthall": "en-pickthall-android",
  "en-sahih": "en-sahih-android",
  "en-taqi-usmani": "en-taqi-usmani-android",
  "en-transliteration": "en-transliteration-android",
  "en-yusufali": "en-yusufali-android",
  "es-cortes": "es-cortes",
  "fr-hamidullah": "fr-hamidullah-android",
  "hi-hindi": "hi-hindi-android",
  "hi-tafsir-farooq": "hi-tafsir-farooq",
  "si-naseem-ismail": "si-naseem-ismail",
  "tr-ates": "tr-ates",
  "ur-kanzuliman": "ur-kanzuliman"
};
// Every tafsir the app offers. Those that came with the translations have no bundle of their own.
export const TAFSIR_EDITIONS = JSON.parse(readFileSync(new URL("../app/data/tafsir-editions.json", import.meta.url), "utf8"))
  .map(({ id }) => id);
const TAFSIR_BUNDLES = TAFSIR_EDITIONS.filter(id => !Object.hasOwn(LEGACY_TRANSLATIONS, id));
// The root pages come one bundle per first letter, named by its code point; their index is grammar-roots.
const ROOT_LETTERS = [
  "0627", "0628", "062a", "062b", "062c", "062d", "062e", "062f", "0630", "0631", "0632", "0633", "0634", "0635",
  "0636", "0637", "0638", "0639", "063a", "0641", "0642", "0643", "0644", "0645", "0646", "0647", "0648", "064a"
];
export const CORE_BUNDLE_IDS = [
  "quran-text-android", "quran-metadata", "quran-metadata-qul-ayah",
  "quran-fonts-qcf-v2", "quran-mushaf", "search", "grammar-morphology", "grammar-roots", "lexicon",
  "lexicon-root-meanings", "words-arabic", "words-en", "words-transliteration",
  "timings-husary", "timings-alafasy",
  ...ROOT_LETTERS.map(letter => `grammar-roots-${letter}`),
  ...TAFSIR_BUNDLES.map(id => `tafsir-${id}`)
].sort();

export function translationCatalog(bundles) {
  const translations = bundles.filter(bundle => bundle.kind === "translation");
  const sourceIds = new Set(translations.map(bundle => bundle.edition));
  const legacyIds = new Map(Object.entries(LEGACY_TRANSLATIONS).map(([id, edition]) => [edition, id]));
  for (const edition of legacyIds.keys()) {
    if (!sourceIds.has(edition)) throw new Error(`Required translation missing: ${edition}`);
  }

  const languageNames = new Intl.DisplayNames("en", { type: "language", fallback: "none" });
  const collator = new Intl.Collator("en");
  const editions = translations.map(({ edition, catalog }) => {
    if (!/^[a-z][a-z0-9-]*$/.test(edition) || !catalog?.name || !catalog.language ||
        !["ltr", "rtl"].includes(catalog.direction)) {
      throw new Error(`Invalid translation metadata: ${edition}`);
    }
    const legacyId = legacyIds.get(edition);
    // The existing selection keeps its text. Give the other version its own ID.
    const alternate = !legacyId && Object.hasOwn(LEGACY_TRANSLATIONS, edition);
    const id = legacyId ?? (alternate ? `${edition}-alternate` : edition);
    const language = catalog.language;
    const languageName = language === "bn" ? "Bangla" : languageNames.of(language) ?? catalog.languageName ?? language;
    return {
      id,
      edition,
      label: alternate ? `${catalog.name} (Alternate edition)` : catalog.name,
      author: catalog.authorNative || catalog.authorLatin || catalog.author || undefined,
      language,
      languageName,
      nativeLanguageName: catalog.languageNativeName || undefined,
      direction: catalog.direction
    };
  });
  if (new Set(editions.map(edition => edition.id)).size !== editions.length) {
    throw new Error("Duplicate translation edition IDs");
  }

  const names = new Map();
  // Prefer the established edition's name when two entries have the same title.
  editions.sort((a, b) => Number(legacyIds.has(b.edition)) - Number(legacyIds.has(a.edition)) || collator.compare(a.id, b.id));
  for (const entry of editions) {
    const key = `${entry.language}:${entry.label}`;
    const count = names.get(key) ?? 0;
    if (count === 1) entry.label += " (Alternate edition)";
    if (count > 1) entry.label += ` (Alternate edition ${count})`;
    names.set(key, count + 1);
  }
  return editions.sort((a, b) => Number(b.language === "en") - Number(a.language === "en") ||
    collator.compare(a.languageName, b.languageName) || collator.compare(a.label, b.label) ||
    collator.compare(a.id, b.id));
}

/** Where a tafsir's files are once unpacked. */
export const tafsirFolder = id =>
  Object.hasOwn(LEGACY_TRANSLATIONS, id) ? `translations/${LEGACY_TRANSLATIONS[id]}` : `tafsir/${id}`;
