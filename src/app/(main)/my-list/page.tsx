"use client";

import { useState, useMemo } from "react";
import { Film, Tv, Sparkles, Heart } from "lucide-react";
import { MediaGrid } from "@/components/media/MediaGrid";
import { EmptyState } from "@/components/common/EmptyState";
import { cn } from "@/lib/utils";
import { useWatchlistStore } from "@/stores/watchlistStore";
import { MediaType } from "@/providers/core/types";

type FilterType = "all" | MediaType;

export default function MyListPage() {
  const [filter, setFilter] = useState<FilterType>("all");
  const items = useWatchlistStore((state) => state.items);

  const filteredItems = useMemo(() => {
    if (filter === "all") return items;
    return items.filter((m) => m.type === filter);
  }, [items, filter]);

  const movieCount = items.filter((w) => w.type === MediaType.MOVIE).length;
  const showCount = items.filter((w) => w.type === MediaType.SERIES).length;
  const animeCount = items.filter((w) => w.type === MediaType.ANIME).length;

  const filterButtons: { type: FilterType; label: string; icon: React.ReactNode; count: number }[] = [
    { type: "all", label: "All", icon: null, count: items.length },
    { type: MediaType.MOVIE, label: "Movies", icon: <Film className="w-4 h-4" />, count: movieCount },
    { type: MediaType.SERIES, label: "TV Shows", icon: <Tv className="w-4 h-4" />, count: showCount },
    { type: MediaType.ANIME, label: "Anime", icon: <Sparkles className="w-4 h-4" />, count: animeCount },
  ];

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 pt-24 pb-12 space-y-6">
      <div className="pb-3 border-b border-white/[0.06]">
        <h1 className="font-editorial text-3xl font-black text-[#F4F4F5]">My List</h1>
      </div>

      {items.length > 0 && (
        <div className="inline-flex items-center gap-1 bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.1] px-2 py-1 shadow-xl shadow-black/40 chamfer-dock overflow-x-auto no-scrollbar">
          {filterButtons.map((btn) => {
            const isActive = filter === btn.type;
            return (
              <button
                key={btn.type}
                onClick={() => setFilter(btn.type)}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap",
                  isActive
                    ? "bg-[#2C2C32] text-white shadow-sm"
                    : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
                )}
              >
                {btn.icon}
                <span>{btn.label}</span>
                <span className={cn("text-[11px] font-mono", isActive ? "text-zinc-300" : "text-zinc-500")}>
                  ({btn.count})
                </span>
              </button>
            );
          })}
        </div>
      )}

      {filteredItems.length > 0 ? (
        <MediaGrid items={filteredItems} showType />
      ) : (
        <EmptyState
          icon={<Heart className="w-8 h-8 text-[#E2B788]" />}
          title={items.length === 0 ? "Your list is empty" : "No titles found in this category"}
          description="Add movies, shows, and anime to your list by clicking 'My List' to save them for later."
        />
      )}
    </div>
  );
}
