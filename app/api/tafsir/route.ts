import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SURAH_AYAH_COUNTS } from "../../lib/constants";
import { findTafsirEdition } from "../../lib/tafsirEditions";
import { getTafsirPassage } from "../../lib/tafsirLoader";
import { readableTafsir } from "../../lib/tafsirText";

export const revalidate = 2592000;

const CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800"
};

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const edition = findTafsirEdition((url.searchParams.get("edition") || "").trim());
  const surah = Number(url.searchParams.get("surah"));
  const ayah = Number(url.searchParams.get("ayah"));

  if (!edition) {
    return NextResponse.json({ error: "Invalid tafsir edition." }, { status: 400 });
  }
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
    return NextResponse.json({ error: "Invalid surah number." }, { status: 400 });
  }
  const maxAyah = SURAH_AYAH_COUNTS[surah - 1] || 0;
  if (!Number.isInteger(ayah) || ayah < 1 || ayah > maxAyah) {
    return NextResponse.json({ error: "Invalid ayah number." }, { status: 400 });
  }

  try {
    const text = readableTafsir(getTafsirPassage(edition.id, surah, ayah), edition);
    return NextResponse.json({ edition: edition.id, surah, ayah, text }, { headers: CACHE_HEADERS });
  } catch {
    return NextResponse.json({ error: "Unable to load tafsir." }, { status: 502 });
  }
}
