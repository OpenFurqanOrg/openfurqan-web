import { NextResponse } from "next/server";
import { SURAH_LIST } from "../../data/surahList";

// The site has the list built in. This stays for pages opened before that.
export const dynamic = "force-static";

export function GET() {
  return NextResponse.json({ surahs: SURAH_LIST });
}
