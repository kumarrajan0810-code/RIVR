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
import { sortMediaItems, type CatalogSort } from "@/lib/mediaFilters";
import { MediaType, type MediaItem } from "@/providers/core/types";

const OFFLINE_PAGE_SIZE = 21;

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
  const pageParam = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);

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
      const animePromise = mediaAggregator
        .search("", {
          type: MediaType.ANIME,
          genre: genres[0],
          year: years[0],
          page: pageParam,
          limit: 24,
        })
        .then((r) => r.items.filter((item) => item.type === MediaType.ANIME));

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
          return NextResponse.json({
            items: sortMediaItems(filtered, sortParam),
            page: pageParam,
            hasMore: liveItems.length >= 18 && pageParam < 15,
          });
        }
      }
    } catch (err) {
      console.error("Anime discover failed:", err);
    }

    const offlineAnime = filterFallbackItems(
      MOCK_ANIME.filter((i) => i.type === MediaType.ANIME),
      genres,
      years,
      countries,
      sortParam
    );
    const start = (pageParam - 1) * OFFLINE_PAGE_SIZE;
    const sliced = offlineAnime.slice(start, start + OFFLINE_PAGE_SIZE);
    return NextResponse.json({
      items: sliced,
      page: pageParam,
      hasMore: start + OFFLINE_PAGE_SIZE < offlineAnime.length,
    });
  }

  const tmdbType: "movie" | "tv" = typeParam === "series" || typeParam === "tv" ? "tv" : "movie";
  const strictMediaType = tmdbType === "movie" ? MediaType.MOVIE : MediaType.SERIES;

  try {
    if (tmdbClient.hasApiKey()) {
      const genreIds = mapGenreNamesToTmdbIds(genres);
      const discoverPromise = tmdbClient.discoverCatalog({
        type: tmdbType,
        genreIds,
        years,
        countries,
        sort: sortParam,
        page: pageParam,
      });
      const timeout = new Promise<MediaItem[]>((resolve) =>
        setTimeout(() => resolve([]), 4500)
      );
      const liveItems = await Promise.race([discoverPromise, timeout]);
      const typedLive = liveItems.filter((item) => item.type === strictMediaType);
      if (typedLive.length > 0) {
        return NextResponse.json({
          items: typedLive,
          page: pageParam,
          hasMore: typedLive.length >= 18 && pageParam < 15,
        });
      }
    }
  } catch (err) {
    console.error("TMDB discover failed:", err);
  }

  // Fallback offline pool from verified mock + curated platform exclusives
  const basePool = tmdbType === "movie" ? MOCK_MOVIES : MOCK_SERIES;
  const extraPool = Object.values(NETWORK_EXCLUSIVE_CATALOG)
    .flat()
    .filter((i) => i.type === strictMediaType);
  const seenKeys = new Set<string>();
  const combinedPool = [...basePool, ...extraPool].filter((item) => {
    if (item.type !== strictMediaType) return false;
    const dedupKey = `${item.type}::${item.externalIds?.tmdbId ?? item.title.toLowerCase()}::${item.year ?? ""}`;
    if (seenKeys.has(dedupKey)) return false;
    seenKeys.add(dedupKey);
    return true;
  });

  const offlineItems = filterFallbackItems(
    combinedPool,
    genres,
    years,
    countries,
    sortParam
  );
  const start = (pageParam - 1) * OFFLINE_PAGE_SIZE;
  const sliced = offlineItems.slice(start, start + OFFLINE_PAGE_SIZE);
  return NextResponse.json({
    items: sliced,
    page: pageParam,
    hasMore: start + OFFLINE_PAGE_SIZE < offlineItems.length,
  });
}
