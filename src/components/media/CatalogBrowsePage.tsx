"use client";

import { useState, useEffect } from "react";
import { MediaGrid } from "@/components/media/MediaGrid";
import {
  CatalogFilterBar,
  type CatalogSortOption,
} from "@/components/media/CatalogFilterBar";
import { LoadMoreButton } from "@/components/ui/LoadMoreButton";
import { Skeleton } from "@/components/ui/Skeleton";
import type { MediaItem } from "@/providers/core/types";

interface CatalogBrowsePageProps {
  title: string;
  discoverType: "movie" | "series" | "anime";
  genres: string[];
  initialItems?: MediaItem[];
}

function buildDiscoverQuery(
  discoverType: "movie" | "series" | "anime",
  sort: CatalogSortOption,
  targetPage: number,
  selectedGenres: string[],
  selectedYears: number[],
  selectedCountries: string[]
): string {
  const params = new URLSearchParams();
  params.set("type", discoverType);
  params.set("sort", sort);
  params.set("page", String(targetPage));
  if (selectedGenres.length > 0) params.set("genres", selectedGenres.join(","));
  if (selectedYears.length > 0) params.set("years", selectedYears.join(","));
  if (selectedCountries.length > 0)
    params.set("countries", selectedCountries.join(","));
  return params.toString();
}

export function CatalogBrowsePage({
  title,
  discoverType,
  genres,
  initialItems = [],
}: CatalogBrowsePageProps) {
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [sort, setSort] = useState<CatalogSortOption>("popularity");
  const [items, setItems] = useState<MediaItem[]>(initialItems);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const toggleItem = <T,>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

  useEffect(() => {
    let active = true;

    async function loadInitial() {
      setLoading(true);
      setPage(1);
      setHasMore(false);
      try {
        const query = buildDiscoverQuery(
          discoverType,
          sort,
          1,
          selectedGenres,
          selectedYears,
          selectedCountries
        );
        const res = await fetch(`/api/media/discover?${query}`);
        if (res.ok && active) {
          const data = await res.json();
          const fetched: MediaItem[] = data.items || [];
          setItems(fetched);
          setHasMore(Boolean(data.hasMore));
        }
      } catch (err) {
        console.error(`Failed to discover ${discoverType}:`, err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, [discoverType, selectedGenres, selectedYears, selectedCountries, sort]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const query = buildDiscoverQuery(
        discoverType,
        sort,
        nextPage,
        selectedGenres,
        selectedYears,
        selectedCountries
      );
      const res = await fetch(`/api/media/discover?${query}`);
      if (res.ok) {
        const data = await res.json();
        const nextItems: MediaItem[] = data.items || [];
        const currentIds = new Set(items.map((p) => p.id));
        const uniqueNew = nextItems.filter((item) => !currentIds.has(item.id));
        setItems((prev) => {
          const prevIds = new Set(prev.map((p) => p.id));
          return [...prev, ...nextItems.filter((item) => !prevIds.has(item.id))];
        });
        setPage(nextPage);
        setHasMore(Boolean(data.hasMore) && uniqueNew.length > 0);
      }
    } catch (err) {
      console.error(`Failed to load more ${discoverType}:`, err);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 pt-24 pb-12 space-y-6">
      <CatalogFilterBar
        title={title}
        genres={genres}
        selectedGenres={selectedGenres}
        onToggleGenre={(g) => setSelectedGenres((prev) => toggleItem(prev, g))}
        onClearGenres={() => setSelectedGenres([])}
        selectedYears={selectedYears}
        onToggleYear={(y) => setSelectedYears((prev) => toggleItem(prev, y))}
        onClearYears={() => setSelectedYears([])}
        selectedCountries={selectedCountries}
        onToggleCountry={(c) =>
          setSelectedCountries((prev) => toggleItem(prev, c))
        }
        onClearCountries={() => setSelectedCountries([])}
        sort={sort}
        onSortChange={setSort}
        onResetAll={() => {
          setSelectedGenres([]);
          setSelectedYears([]);
          setSelectedCountries([]);
        }}
      />

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-4 md:gap-5">
          {Array.from({ length: 14 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="aspect-poster w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <MediaGrid items={items} />
          {hasMore && items.length > 0 && (
            <LoadMoreButton onClick={handleLoadMore} loading={loadingMore} />
          )}
        </>
      )}
    </div>
  );
}
