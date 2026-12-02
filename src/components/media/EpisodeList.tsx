"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LayoutGrid, List, Loader2, Play, Search, Star, X } from "lucide-react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SeasonSelector } from "@/components/media/SeasonSelector";
import { cn, formatRuntime } from "@/lib/utils";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import type { Episode, Season, WatchProgress } from "@/providers/core/types";

interface EpisodeCardProps {
  episode: Episode;
  progress?: WatchProgress;
  viewMode?: "list" | "grid";
  className?: string;
}

function formatAirDate(dateStr?: string): string | null {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function EpisodeCard({
  episode,
  progress: propProgress,
  viewMode = "list",
  className,
}: EpisodeCardProps) {
  const { getProgress } = useWatchHistory();
  const progress = propProgress || getProgress(episode.seriesId, episode.id);

  const watchHref =
    progress && progress.position > 0
      ? `/watch/${episode.seriesId}?episode=${episode.id}&t=${Math.floor(progress.position)}${progress.provider ? `&server=${encodeURIComponent(progress.provider)}` : ""}`
      : `/watch/${episode.seriesId}?episode=${episode.id}`;

  const airDateLabel = formatAirDate(episode.airDate);
  const runtimeLabel = episode.runtime ? formatRuntime(episode.runtime) : null;

  if (viewMode === "grid") {
    return (
      <Link
        href={watchHref}
        className={cn(
          "group flex flex-col rounded-xl overflow-hidden bg-[#121216]/95 hover:bg-[#191920] border transition-all duration-200",
          progress && progress.position > 0
            ? "border-[#E2B788]/40"
            : "border-white/[0.07] hover:border-white/[0.2]",
          className
        )}
      >
        <div className="relative w-full aspect-video bg-[#181822] overflow-hidden">
          {episode.thumbnail ? (
            <Image
              src={episode.thumbnail}
              alt={episode.title}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Play className="w-7 h-7 text-zinc-600" />
            </div>
          )}

          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/45 transition-all flex items-center justify-center">
            <div className="opacity-0 group-hover:opacity-100 transition-all scale-90 group-hover:scale-100 w-10 h-10 rounded-full bg-[#F4F4F5] text-[#08080B] flex items-center justify-center shadow-xl">
              <Play className="w-4 h-4 fill-[#08080B] ml-0.5" />
            </div>
          </div>

          <div className="absolute bottom-2 left-2 flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-black/75 backdrop-blur-md text-[10px] font-mono font-semibold text-white">
              E{episode.episodeNumber}
            </span>
            {episode.rating && episode.rating > 0 ? (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-md text-[10px] font-semibold text-white">
                <Star className="w-2.5 h-2.5 fill-[#E2B788] text-[#E2B788]" />
                {episode.rating.toFixed(1)}
              </span>
            ) : null}
          </div>

          {progress && (
            <div className="absolute bottom-0 left-0 right-0 p-1 bg-gradient-to-t from-black/90 to-transparent">
              <ProgressBar value={progress.percentage} color="gold" />
            </div>
          )}
        </div>

        <div className="p-3.5 space-y-1.5 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-white group-hover:text-[#E2B788] transition-colors truncate">
              {episode.title}
            </h4>
            {progress && progress.position > 0 && (
              <span className="text-[10px] font-mono font-semibold text-[#E2B788] shrink-0">
                {Math.floor(progress.position / 60)}m
              </span>
            )}
          </div>
          {(runtimeLabel || airDateLabel) && (
            <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
              {runtimeLabel && <span>{runtimeLabel}</span>}
              {runtimeLabel && airDateLabel && <span className="text-zinc-600">·</span>}
              {airDateLabel && <span>{airDateLabel}</span>}
            </div>
          )}
          {episode.overview && (
            <p className="text-xs text-zinc-400/90 line-clamp-2 leading-relaxed">
              {episode.overview}
            </p>
          )}
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={watchHref}
      className={cn(
        "group relative flex items-center gap-3.5 sm:gap-5 rounded-xl bg-[#121216]/90 hover:bg-[#191920] border px-3.5 sm:px-5 py-3.5 transition-all duration-200",
        progress && progress.position > 0
          ? "border-[#E2B788]/40"
          : "border-white/[0.06] hover:border-white/[0.16]",
        className
      )}
    >
      {/* Left Episode Number */}
      <div className="w-6 sm:w-8 flex-shrink-0 text-center text-sm sm:text-base font-medium text-zinc-400 group-hover:text-white transition-colors tabular-nums">
        {episode.episodeNumber}
      </div>

      {/* 16:9 Still Thumbnail with Rating Overlay */}
      <div className="relative flex-shrink-0 w-32 sm:w-44 aspect-video rounded-lg bg-[#181822] overflow-hidden">
        {episode.thumbnail ? (
          <Image
            src={episode.thumbnail}
            alt={episode.title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            sizes="(max-width: 640px) 128px, 184px"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Play className="w-6 h-6 text-zinc-600" />
          </div>
        )}

        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/45 transition-all flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-all transform scale-75 group-hover:scale-100">
            <div className="w-9 h-9 rounded-full bg-[#F4F4F5] text-[#08080B] flex items-center justify-center shadow-xl">
              <Play className="w-4 h-4 fill-[#08080B] ml-0.5" />
            </div>
          </div>
        </div>

        {episode.rating && episode.rating > 0 ? (
          <div className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-sm inline-flex items-center gap-1 text-[10px] font-semibold text-white">
            <Star className="w-2.5 h-2.5 fill-[#E2B788] text-[#E2B788]" />
            <span>{episode.rating.toFixed(1)}</span>
          </div>
        ) : null}

        {progress && (
          <div className="absolute bottom-0 left-0 right-0 p-1 bg-gradient-to-t from-black/90 to-transparent">
            <ProgressBar value={progress.percentage} color="gold" />
          </div>
        )}
      </div>

      {/* Episode Content */}
      <div className="flex-1 min-w-0 py-0.5">
        <div className="flex items-center gap-2 flex-wrap">
          <h4 className="text-sm sm:text-[15px] font-semibold text-white group-hover:text-[#E2B788] transition-colors truncate">
            {episode.title}
          </h4>
          {progress && progress.position > 0 && (
            <span className="text-[10px] font-mono font-semibold text-[#E2B788] bg-[#E2B788]/15 px-1.5 py-0.5 rounded border border-[#E2B788]/30">
              {Math.floor(progress.position / 60)}m watched
            </span>
          )}
        </div>

        {(runtimeLabel || airDateLabel) && (
          <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-0.5">
            {runtimeLabel && <span>{runtimeLabel}</span>}
            {runtimeLabel && airDateLabel && <span className="text-zinc-600">·</span>}
            {airDateLabel && <span>{airDateLabel}</span>}
          </div>
        )}

        {episode.overview && (
          <p className="text-xs sm:text-[13px] text-zinc-400/90 line-clamp-2 mt-1.5 leading-relaxed">
            {episode.overview}
          </p>
        )}
      </div>

      {/* Right Circular Play Action */}
      <div className="hidden sm:flex w-9 h-9 rounded-full bg-white/[0.04] group-hover:bg-[#F4F4F5] border border-white/[0.08] items-center justify-center text-zinc-400 group-hover:text-[#08080B] shrink-0 transition-all">
        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
      </div>
    </Link>
  );
}

interface EpisodeListProps {
  episodes: Episode[];
  seasons?: Season[];
  activeSeason?: number;
  onSeasonChange?: (seasonNumber: number) => void;
  loading?: boolean;
  className?: string;
}

export function EpisodeList({
  episodes,
  seasons,
  activeSeason,
  onSeasonChange,
  loading = false,
  className,
}: EpisodeListProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  const filteredEpisodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return episodes;
    return episodes.filter(
      (ep) =>
        ep.title.toLowerCase().includes(q) ||
        (ep.overview || "").toLowerCase().includes(q) ||
        String(ep.episodeNumber).includes(q)
    );
  }, [episodes, query]);

  return (
    <div className={cn("space-y-4", className)}>
      {/* Top Season Dropdown & Utility Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          {seasons &&
          seasons.length > 0 &&
          typeof activeSeason === "number" &&
          onSeasonChange ? (
            <SeasonSelector
              seasons={seasons}
              activeSeason={activeSeason}
              onSeasonChange={onSeasonChange}
            />
          ) : (
            <h2 className="text-lg sm:text-xl font-bold text-white">Episodes</h2>
          )}
          <p className="text-xs text-zinc-400 mt-0.5">
            {filteredEpisodes.length}{" "}
            {filteredEpisodes.length === 1 ? "episode" : "episodes"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {searchOpen && (
            <div className="relative w-44 sm:w-56">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter episodes..."
                autoFocus
                className="w-full h-9 pl-3 pr-8 rounded-full bg-[#16161B] border border-white/[0.14] text-xs text-white placeholder:text-zinc-500 outline-none focus:border-[#E2B788]/60"
              />
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSearchOpen(false);
                }}
                aria-label="Close episode filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search episodes"
            className={cn(
              "w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer",
              searchOpen || query
                ? "bg-[#2C2C32] border-white/25 text-white"
                : "bg-[#141418] border-white/[0.08] text-zinc-400 hover:text-white hover:border-white/20"
            )}
          >
            <Search className="w-4 h-4" />
          </button>

          {/* List / Grid View Switcher */}
          <div className="inline-flex items-center gap-1 bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.1] px-2 py-1 shadow-xl shadow-black/40 chamfer-dock">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              className={cn(
                "w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer",
                viewMode === "list"
                  ? "bg-[#2C2C32] text-white shadow-sm"
                  : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
              )}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              className={cn(
                "w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer",
                viewMode === "grid"
                  ? "bg-[#2C2C32] text-white shadow-sm"
                  : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-14 flex justify-center">
          <Loader2 className="w-8 h-8 text-[#E2B788] animate-spin" />
        </div>
      ) : filteredEpisodes.length === 0 ? (
        <div className="text-center py-12 text-zinc-400 border border-white/[0.06] rounded-xl bg-[#111116]">
          <p className="text-sm">No episodes match your filter.</p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEpisodes.map((episode) => (
            <EpisodeCard key={episode.id} episode={episode} viewMode="grid" />
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredEpisodes.map((episode) => (
            <EpisodeCard key={episode.id} episode={episode} viewMode="list" />
          ))}
        </div>
      )}
    </div>
  );
}
