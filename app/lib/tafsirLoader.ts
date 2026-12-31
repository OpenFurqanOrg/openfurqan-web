import "server-only";
import { DatabaseSync, type StatementSync } from "node:sqlite";
import { brotliDecompressSync } from "node:zlib";
import { dataPath } from "./dataPath";

let selectPassages: StatementSync | undefined;

/** What a tafsir says about an ayah, as its source has it. One passage often covers several ayahs. */
export const getTafsirPassage = (edition: string, surah: number, ayah: number) => {
  selectPassages ??= new DatabaseSync(dataPath("tafsirs.sqlite"), { readOnly: true }).prepare(
    "SELECT passages FROM tafsir WHERE edition = ? AND surah = ? AND ayah <= ? ORDER BY ayah DESC LIMIT 1"
  );
  const row = selectPassages.get(edition, surah, ayah) as { passages: Uint8Array } | undefined;
  if (!row) return "";

  const passages = JSON.parse(brotliDecompressSync(row.passages).toString("utf8")) as [number, number, string][];
  return passages.find(([from, to]) => from <= ayah && to >= ayah)?.[2] ?? "";
};
