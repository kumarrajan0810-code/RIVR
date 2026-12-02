"use client";

import { useState, useEffect } from "react";
import { MediaGrid } from "@/components/media/MediaGrid";
import {
  CatalogFilterBar,
  type CatalogSortOption,
} from "@/components/media/CatalogFilterBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { MOCK_MOVIES, GENRES } from "@/providers/mock/data";
import type { MediaItem } from "@/providers/core/types";

const MOVIE_GENRE_NAMES = GENRES.filter((g) =>
  ["28", "12", "16", "35", "80", "18", "14", "27", "878", "53"].includes(g.id)
).map((g) => g.name);

export default function MoviesPage() {
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [sort, setSort] = useState<CatalogSortOption>("popularity");
  const [movies, setMovies] = useState<MediaItem[]>(MOCK_MOVIES);
  const [loading, setLoading] = useState(false);

  const toggleItem = <T,>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

  useEffect(() => {
    let active = true;

    async function loadMovies() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("type", "movie");
        params.set("sort", sort);
        if (selectedGenres.length > 0) params.set("genres", selectedGenres.join(","));
        if (selectedYears.length > 0) params.set("years", selectedYears.join(","));
        if (selectedCountries.length > 0)
          params.set("countries", selectedCountries.join(","));

        const res = await fetch(`/api/media/discover?${params.toString()}`);
        if (res.ok && active) {
          const data = await res.json();
          setMovies(data.items || []);
          return;
        }
      } catch (err) {
        console.error("Failed to discover movies:", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadMovies();
    return () => {
      active = false;
    };
  }, [selectedGenres, selectedYears, selectedCountries, sort]);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 pt-24 pb-12 space-y-6">
      <CatalogFilterBar
        title="All movies"
        genres={MOVIE_GENRE_NAMES}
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
        <MediaGrid items={movies} />
      )}
    </div>
  );
}
