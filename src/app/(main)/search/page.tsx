"use client";

import { useState, useEffect } from "react";
import { Search, X, Film, Tv, Sparkles, Loader2 } from "lucide-react";
import { MediaGrid } from "@/components/media/MediaGrid";
import {
  CatalogFilterBar,
  type CatalogSortOption,
} from "@/components/media/CatalogFilterBar";
import { NoResultsState } from "@/components/common/EmptyState";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import { GENRES } from "@/providers/mock/data";
import { MediaType, type MediaItem } from "@/providers/core/types";

type FilterType = "all" | MediaType;

const MOVIE_GENRE_NAMES = GENRES.filter((g) =>
  ["28", "12", "16", "35", "80", "18", "14", "27", "878", "53"].includes(g.id)
).map((g) => g.name);

const TV_GENRE_NAMES = GENRES.filter((g) =>
  ["18", "80", "10765", "9648", "35", "10759", "16", "99"].includes(g.id)
).map((g) => g.name);

const ANIME_GENRE_NAMES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Horror",
  "Mystery",
  "Psychological",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
  "Supernatural",
  "Thriller",
];

const ALL_GENRE_NAMES = Array.from(
  new Set([...MOVIE_GENRE_NAMES, ...TV_GENRE_NAMES, ...ANIME_GENRE_NAMES])
).sort((a, b) => a.localeCompare(b));

function getGenresForType(filter: FilterType): string[] {
  if (filter === MediaType.MOVIE) return MOVIE_GENRE_NAMES;
  if (filter === MediaType.SERIES) return TV_GENRE_NAMES;
  if (filter === MediaType.ANIME) return ANIME_GENRE_NAMES;
  return ALL_GENRE_NAMES;
}

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [sort, setSort] = useState<CatalogSortOption>("popularity");
  const [results, setResults] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const debouncedQuery = useDebounce(query, 350);

  const toggleItem = <T,>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

  const hasActiveSearch = Boolean(
    debouncedQuery.trim() ||
      selectedGenres.length > 0 ||
      selectedYears.length > 0 ||
      selectedCountries.length > 0
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      const initialQ = new URLSearchParams(window.location.search).get("q");
      if (initialQ) {
        const t = setTimeout(() => setQuery(initialQ), 0);
        return () => clearTimeout(t);
      }
    }
  }, []);

  useEffect(() => {
    if (!hasActiveSearch) return;

    let active = true;
    async function performSearch() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
        if (filter !== "all") params.set("type", filter);
        if (selectedGenres.length > 0) params.set("genres", selectedGenres.join(","));
        if (selectedYears.length > 0) params.set("years", selectedYears.join(","));
        if (selectedCountries.length > 0)
          params.set("countries", selectedCountries.join(","));
        params.set("sort", sort);

        const res = await fetch(`/api/media/search?${params.toString()}`);
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          setResults(data.items || []);
        } else {
          setResults([]);
        }
      } catch (err) {
        console.error("Search error:", err);
        if (active) setResults([]);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    performSearch();
    return () => {
      active = false;
    };
  }, [
    debouncedQuery,
    filter,
    selectedGenres,
    selectedYears,
    selectedCountries,
    sort,
    hasActiveSearch,
  ]);

  const filterButtons: { type: FilterType; label: string; icon: React.ReactNode }[] = [
    { type: "all", label: "All", icon: null },
    { type: MediaType.MOVIE, label: "Movies", icon: <Film className="w-4 h-4" /> },
    { type: MediaType.SERIES, label: "TV Shows", icon: <Tv className="w-4 h-4" /> },
    { type: MediaType.ANIME, label: "Anime", icon: <Sparkles className="w-4 h-4" /> },
  ];

  const availableGenres = getGenresForType(filter);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 pt-24 pb-12 space-y-6">
      <div className="pb-3 border-b border-white/[0.06]">
        <h1 className="font-editorial text-3xl font-black text-[#F4F4F5]">Search</h1>
      </div>

      {/* Search input */}
      <div className="relative max-w-2xl">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#E2B788]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search RIVR for movies, TV shows, and anime..."
          className="w-full pl-12 pr-10 py-3.5 rounded-lg bg-[#111116] border border-white/[0.12] text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-[#E2B788]/60 text-sm transition-colors"
          autoFocus
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md hover:bg-white/10 text-muted-foreground cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Type Tabs + Catalog Filters (same Genres, Years, Countries, Sort filters as Movies / TV / Anime) */}
      <div className="space-y-4">
        <div className="inline-flex items-center gap-1 bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.1] px-2 py-1 shadow-xl shadow-black/40 chamfer-dock overflow-x-auto no-scrollbar">
          {filterButtons.map((btn) => (
            <button
              key={btn.type}
              type="button"
              onClick={() => setFilter(btn.type)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap",
                filter === btn.type
                  ? "bg-[#2C2C32] text-white shadow-sm"
                  : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
              )}
            >
              {btn.icon}
              <span>{btn.label}</span>
            </button>
          ))}
        </div>

        <CatalogFilterBar
          genres={availableGenres}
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
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 text-[#E2B788] animate-spin" />
        </div>
      ) : hasActiveSearch ? (
        results.length > 0 ? (
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">
              {results.length} result{results.length !== 1 ? "s" : ""}
              {debouncedQuery.trim() ? ` for "${debouncedQuery}"` : ""}
            </p>
            <MediaGrid items={results} showType />
          </div>
        ) : (
          <NoResultsState query={debouncedQuery || "selected filters"} />
        )
      ) : (
        <div className="text-center py-20 border border-white/[0.06] rounded-lg bg-[#0D0D12]">
          <div className="w-16 h-16 rounded-xl bg-[#111116] border border-white/10 flex items-center justify-center mx-auto mb-4">
            <Search className="w-7 h-7 text-[#E2B788]" />
          </div>
          <h2 className="font-editorial text-lg font-bold text-[#F4F4F5] mb-1">Search RIVR</h2>
          <p className="text-sm text-muted-foreground">
            Find any movie, TV show, or anime across all providers
          </p>
        </div>
      )}
    </div>
  );
}
