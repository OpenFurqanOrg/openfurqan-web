"use client";

import { useMemo, useState } from "react";
import { searchSurahs } from "../../lib/searchSurahs";
import type { Surah } from "./types";

export function useHomeFilters(surahs: Surah[]) {
  const [query, setQuery] = useState("");
  const surahMatches = useMemo(() => searchSurahs(surahs, query), [query, surahs]);
  return { query, setQuery, surahMatches };
}
