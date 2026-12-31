import editions from "../data/tafsir-editions.json";

export type TafsirEdition = {
  id: string;
  label: string;
  language: string;
  languageName: string;
  direction: "ltr" | "rtl";
};

/** Grouped by language. The first one is what a new reader sees. */
export const TAFSIR_EDITIONS = editions as readonly TafsirEdition[];

export const findTafsirEdition = (editionId: string) =>
  TAFSIR_EDITIONS.find((edition) => edition.id === editionId);

export const groupTafsirsByLanguage = (list: readonly TafsirEdition[]) => {
  const groups = new Map<string, TafsirEdition[]>();
  for (const edition of list) {
    const group = groups.get(edition.languageName);
    if (group) group.push(edition);
    else groups.set(edition.languageName, [edition]);
  }
  return Array.from(groups);
};
