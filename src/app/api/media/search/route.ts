import { NextRequest, NextResponse } from "next/server";
import { mediaAggregator } from "@/providers/core/aggregator";
import { tmdbClient } from "@/providers/tmdb/client";
import { GENRES, MOCK_ANIME, MOCK_MOVIES, MOCK_SERIES } from "@/providers/mock/data";
import { NETWORK_EXCLUSIVE_CATALOG } from "@/providers/mock/networkCatalog";
import { filterAndSortMediaItems, type CatalogSort } from "@/lib/mediaFilters";
import { MediaType, type MediaItem } from "@/providers/core/types";

function mapGenreNamesToTmdbIds(names: string[]): string[] {
  const ids: string[] = [];
  for (const name of names) {
    if (/^\d+$/.test(name)) {
      ids.push(name);
      continue;
    }
    const lower = name.toLowerCase();
    const alias =
      lower === "sci-fi"
        ? "science fiction"
        : lower === "action" || lower === "adventure"
          ? lower
          : lower;
    const found =
      GENRES.find((g) => g.name.toLowerCase() === lower) ||
      GENRES.find((g) => g.name.toLowerCase() === alias);
    if (found) ids.push(found.id);
  }
  return ids;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const typeParam = searchParams.get("type");
  const type = typeParam ? (typeParam as MediaType) : undefined;

  const genresParam = searchParams.get("genres") || searchParams.get("genre") || "";
  const yearsParam = searchParams.get("years") || searchParams.get("year") || "";
  const countriesParam = searchParams.get("countries") || "";
  const sort = (searchParams.get("sort") || "popularity") as CatalogSort;
  const page = parseInt(searchParams.get("page") ?? "1", 10);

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

  if (!query.trim() && genres.length === 0 && years.length === 0 && countries.length === 0) {
    return NextResponse.json({ items: [], total: 0, page: 1, totalPages: 0 });
  }

  // When browsing via catalog filters without a text query and TMDB key is available,
  // use TMDB discover so multi-year, multi-genre, country, and sort parameters apply accurately.
  if (
    !query.trim() &&
    type !== MediaType.ANIME &&
    tmdbClient.hasApiKey() &&
    (countries.length > 0 || genres.length > 1 || years.length > 1 || sort !== "popularity")
  ) {
    try {
      const genreIds = mapGenreNamesToTmdbIds(genres);
      const discoverTasks: Promise<MediaItem[]>[] = [];

      if (!type || type === MediaType.MOVIE) {
        discoverTasks.push(
          tmdbClient.discoverCatalog({
            type: "movie",
            genreIds,
            years,
            countries,
            sort,
            page: isNaN(page) ? 1 : page,
          })
        );
      }
      if (!type || type === MediaType.SERIES) {
        discoverTasks.push(
          tmdbClient.discoverCatalog({
            type: "tv",
            genreIds,
            years,
            countries,
            sort,
            page: isNaN(page) ? 1 : page,
          })
        );
      }
      if (!type && countries.length === 0) {
        discoverTasks.push(
          mediaAggregator
            .search("", {
              type: MediaType.ANIME,
              genre: genres[0],
              year: years[0],
              limit: 24,
            })
            .then((r) => r.items)
        );
      }

      const settled = await Promise.allSettled(discoverTasks);
      const merged: MediaItem[] = [];
      for (const s of settled) {
        if (s.status === "fulfilled") merged.push(...s.value);
      }

      if (merged.length > 0) {
        const filtered = filterAndSortMediaItems(merged, {
          genres,
          years,
          countries,
          sort,
        });
        return NextResponse.json({
          items: filtered,
          total: filtered.length,
          page: isNaN(page) ? 1 : page,
          totalPages: 1,
        });
      }
    } catch (err) {
      console.error("Search discover fallback error:", err);
    }
  }

  const result = await mediaAggregator.search(query, {
    type,
    genre: genres.length === 1 ? genres[0] : undefined,
    year: years.length === 1 ? years[0] : undefined,
    page: isNaN(page) ? 1 : page,
    limit: 24,
  });

  const filtered = filterAndSortMediaItems(result.items, {
    genres,
    years,
    countries,
    sort,
  });

  if (result.items.length > 0) {
    return NextResponse.json({
      items: filtered,
      total: filtered.length,
      page: result.page,
      totalPages: result.totalPages,
    });
  }

  // Fallback to verified local/catalog pool when upstream providers are unreachable/empty
  const extraPool = Object.values(NETWORK_EXCLUSIVE_CATALOG).flat();
  const seenKeys = new Set<string>();
  const offlinePool = [...MOCK_MOVIES, ...MOCK_SERIES, ...MOCK_ANIME, ...extraPool].filter((item) => {
    const dedupKey = `${item.type}::${item.externalIds?.tmdbId ?? item.title.toLowerCase()}::${item.year ?? ""}`;
    if (seenKeys.has(dedupKey)) return false;
    seenKeys.add(dedupKey);
    return true;
  });
  const qLower = query.trim().toLowerCase();
  const offlineMatched = offlinePool.filter((item) => {
    if (type && item.type !== type) return false;
    if (!qLower) return true;
    return (
      item.title.toLowerCase().includes(qLower) ||
      item.overview.toLowerCase().includes(qLower) ||
      Boolean(item.originalTitle?.toLowerCase().includes(qLower))
    );
  });

  const fallbackFiltered = filterAndSortMediaItems(offlineMatched, {
    genres,
    years,
    countries,
    sort,
  });

  return NextResponse.json({
    items: fallbackFiltered,
    total: fallbackFiltered.length,
    page: 1,
    totalPages: fallbackFiltered.length > 0 ? 1 : 0,
  });
}
