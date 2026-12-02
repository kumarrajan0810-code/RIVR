import { NextRequest, NextResponse } from "next/server";
import { tmdbClient } from "@/providers/tmdb/client";
import { mediaAggregator } from "@/providers/core/aggregator";
import {
  GENRES,
  MOCK_ANIME,
  MOCK_MOVIES,
  MOCK_SERIES,
} from "@/providers/mock/data";
import { NETWORK_EXCLUSIVE_CATALOG } from "@/providers/mock/networkCatalog";
import { MediaType, type MediaItem } from "@/providers/core/types";

type CatalogSort = "popularity" | "rating" | "newest" | "title";

function sortMediaItems(items: MediaItem[], sort: CatalogSort): MediaItem[] {
  const copy = [...items];
  if (sort === "rating") {
    return copy.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  }
  if (sort === "newest") {
    return copy.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  }
  if (sort === "title") {
    return copy.sort((a, b) => a.title.localeCompare(b.title));
  }
  return copy.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
}

function mapGenreNamesToTmdbIds(names: string[]): string[] {
  const ids: string[] = [];
  for (const name of names) {
    if (/^\d+$/.test(name)) {
      ids.push(name);
      continue;
    }
    const found = GENRES.find(
      (g) => g.name.toLowerCase() === name.toLowerCase()
    );
    if (found) ids.push(found.id);
  }
  return ids;
}

function filterFallbackItems(
  pool: MediaItem[],
  genres: string[],
  years: number[],
  countries: string[],
  sort: CatalogSort
): MediaItem[] {
  let result = [...pool];

  if (genres.length > 0) {
    const genreSet = new Set(genres.map((g) => g.toLowerCase()));
    result = result.filter((item) =>
      item.genres.some((g) => genreSet.has(g.name.toLowerCase()))
    );
  }

  if (years.length > 0) {
    const yearSet = new Set(years);
    result = result.filter((item) => item.year && yearSet.has(item.year));
  }

  if (countries.length > 0) {
    const langMap: Record<string, string[]> = {
      JP: ["ja"],
      KR: ["ko"],
      FR: ["fr"],
      DE: ["de"],
      ES: ["es"],
      IT: ["it"],
      IN: ["hi", "ta", "te"],
      CN: ["zh"],
      TH: ["th"],
      TR: ["tr"],
      BR: ["pt"],
      MX: ["es"],
      US: ["en"],
      GB: ["en"],
      CA: ["en", "fr"],
      AU: ["en"],
    };
    const allowedLangs = new Set(
      countries.flatMap((c) => langMap[c] || ["en"])
    );
    const countryFiltered = result.filter(
      (item) => !item.language || allowedLangs.has(item.language.toLowerCase())
    );
    if (countryFiltered.length > 0) result = countryFiltered;
  }

  return sortMediaItems(result, sort);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const typeParam = (searchParams.get("type") || "movie").toLowerCase();
  const genresParam = searchParams.get("genres") || "";
  const yearsParam = searchParams.get("years") || "";
  const countriesParam = searchParams.get("countries") || "";
  const sortParam = (searchParams.get("sort") || "popularity") as CatalogSort;

  const genres = genresParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const years = yearsParam
    .split(",")
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => !Number.isNaN(n));
  const countries = countriesParam
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  if (typeParam === "anime") {
    try {
      const hasFilters = genres.length > 0 || years.length > 0;
      const animePromise = hasFilters
        ? mediaAggregator
            .search("", {
              type: MediaType.ANIME,
              genre: genres[0],
              year: years[0],
              limit: 36,
            })
            .then((r) => r.items)
        : mediaAggregator.getPopular(MediaType.ANIME);

      const timeout = new Promise<MediaItem[]>((resolve) =>
        setTimeout(() => resolve([]), 4500)
      );
      const liveItems = await Promise.race([animePromise, timeout]);
      if (liveItems.length > 0) {
        let filtered = liveItems;
        if (genres.length > 1) {
          const gSet = new Set(genres.map((g) => g.toLowerCase()));
          filtered = filtered.filter((item) =>
            item.genres.some((g) => gSet.has(g.name.toLowerCase()))
          );
        }
        if (years.length > 1) {
          const ySet = new Set(years);
          filtered = filtered.filter((item) => item.year && ySet.has(item.year));
        }
        if (filtered.length > 0) {
          return NextResponse.json({ items: sortMediaItems(filtered, sortParam) });
        }
      }
    } catch (err) {
      console.error("Anime discover failed:", err);
    }

    return NextResponse.json({
      items: filterFallbackItems(MOCK_ANIME, genres, years, countries, sortParam),
    });
  }

  const tmdbType: "movie" | "tv" = typeParam === "series" || typeParam === "tv" ? "tv" : "movie";

  try {
    if (tmdbClient.hasApiKey()) {
      const genreIds = mapGenreNamesToTmdbIds(genres);
      const discoverPromise = tmdbClient.discoverCatalog({
        type: tmdbType,
        genreIds,
        years,
        countries,
        sort: sortParam,
        page: 1,
      });
      const timeout = new Promise<MediaItem[]>((resolve) =>
        setTimeout(() => resolve([]), 4500)
      );
      const liveItems = await Promise.race([discoverPromise, timeout]);
      if (liveItems.length > 0) {
        return NextResponse.json({ items: liveItems });
      }
    }
  } catch (err) {
    console.error("TMDB discover failed:", err);
  }

  // Fallback offline pool from verified mock + curated platform exclusives
  const basePool = tmdbType === "movie" ? MOCK_MOVIES : MOCK_SERIES;
  const extraPool = Object.values(NETWORK_EXCLUSIVE_CATALOG)
    .flat()
    .filter((i) =>
      tmdbType === "movie"
        ? i.type === MediaType.MOVIE
        : i.type === MediaType.SERIES
    );
  const combinedPool = [...basePool, ...extraPool].filter(
    (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx
  );

  return NextResponse.json({
    items: filterFallbackItems(combinedPool, genres, years, countries, sortParam),
  });
}
