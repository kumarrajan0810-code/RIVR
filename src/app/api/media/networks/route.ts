import { NextRequest, NextResponse } from "next/server";
import { tmdbClient } from "@/providers/tmdb/client";
import { NETWORK_EXCLUSIVE_CATALOG } from "@/providers/mock/networkCatalog";
import { getStreamingNetworkById } from "@/lib/networks";
import { MediaType, type MediaItem } from "@/providers/core/types";

function filterByType(items: MediaItem[], typeParam: string): MediaItem[] {
  if (typeParam === "series" || typeParam === "tv") {
    return items.filter((i) => i.type === MediaType.SERIES);
  }
  if (typeParam === "movie") {
    return items.filter((i) => i.type === MediaType.MOVIE);
  }
  return items;
}

function getForeignExclusiveIds(activeNetworkId: string): Set<string> {
  const ids = new Set<string>();
  for (const [netId, items] of Object.entries(NETWORK_EXCLUSIVE_CATALOG)) {
    if (netId === activeNetworkId) continue;
    for (const item of items) {
      ids.add(item.id);
    }
  }
  return ids;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const networkKey = (searchParams.get("network") || "netflix").toLowerCase();
  const typeParam = (searchParams.get("type") || "all").toLowerCase();
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const config = getStreamingNetworkById(networkKey);

  const curatedForPlatform = filterByType(
    NETWORK_EXCLUSIVE_CATALOG[config.id] || [],
    typeParam
  );
  const foreignExclusiveIds = getForeignExclusiveIds(config.id);
  const curatedIds = new Set(curatedForPlatform.map((item) => item.id));

  try {
    if (tmdbClient.hasApiKey()) {
      const fetchSeries =
        typeParam === "all" || typeParam === "series" || typeParam === "tv";
      const fetchMovies = typeParam === "all" || typeParam === "movie";

      // Query strict network Originals for TV (HBO combines HBO 49 + Max 3186)
      // and subscription-only (flatrate) movies for the provider.
      const networkQueryId = config.id === "hbo" ? "49|3186" : config.networkId;

      const tmdbPromise = Promise.all([
        fetchSeries ? tmdbClient.getByNetwork(networkQueryId, page) : Promise.resolve([]),
        fetchMovies
          ? tmdbClient.getByWatchProvider(config.providerId, "movie", page)
          : Promise.resolve([]),
      ]);

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("TMDB network request timed out")), 4500)
      );

      const [networkTvItems, movieItems] = await Promise.race([
        tmdbPromise,
        timeoutPromise,
      ]);

      const discovered = [...networkTvItems, ...movieItems].filter(
        (item, index, self) =>
          self.findIndex((t) => t.id === item.id) === index &&
          Boolean(item.poster || item.backdrop) &&
          !foreignExclusiveIds.has(item.id)
      );

      // On page 1, lead with verified flagship exclusives for this platform,
      // then append newly discovered live TMDB items without duplicates.
      const merged =
        page === 1
          ? [
              ...curatedForPlatform,
              ...discovered.filter((item) => !curatedIds.has(item.id)),
            ]
          : discovered.filter((item) => !curatedIds.has(item.id));

      if (merged.length > 0) {
        return NextResponse.json({
          network: config,
          page,
          items: merged,
        });
      }
    }
  } catch (err) {
    console.error("Error fetching network media, serving exclusive fallback:", err);
  }

  return NextResponse.json({
    network: config,
    page,
    items: page === 1 ? curatedForPlatform : [],
  });
}
