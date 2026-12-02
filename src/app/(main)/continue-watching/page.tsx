"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { PlayCircle, Play, Trash2, Clock } from "lucide-react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState } from "@/components/common/EmptyState";
import { useHistoryStore } from "@/stores/historyStore";
import { MediaType } from "@/providers/core/types";

export default function ContinueWatchingPage() {
  const { items: continueWatching, removeProgress, clearHistory } = useHistoryStore();
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);

    const syncHistory = () => {
      useHistoryStore.persist.rehydrate();
    };
    window.addEventListener("focus", syncHistory);
    window.addEventListener("pageshow", syncHistory);
    window.addEventListener("storage", syncHistory);
    return () => {
      window.removeEventListener("focus", syncHistory);
      window.removeEventListener("pageshow", syncHistory);
      window.removeEventListener("storage", syncHistory);
    };
  }, []);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 pt-24 pb-12 space-y-6">
      <div className="flex items-end justify-between pb-3 border-b border-white/[0.06]">
        <h1 className="font-editorial text-3xl font-black text-[#F4F4F5]">Continue Watching</h1>
        {hasMounted && continueWatching.length > 0 && (
          <button
            onClick={() => clearHistory()}
            className="text-xs font-mono uppercase tracking-wider text-muted-foreground hover:text-red-400 transition-colors flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111116] border border-white/10 hover:border-red-500/30 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {hasMounted && continueWatching.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
          {continueWatching.map((item) => {
            const progress = item.progress;
            const episodeLabel = progress?.seasonNumber && progress?.episodeNumber
              ? `Season ${progress.seasonNumber}, Episode ${progress.episodeNumber}`
              : progress?.episodeNumber
                ? `Episode ${progress.episodeNumber}`
                : item.type === MediaType.MOVIE
                  ? "Movie"
                  : null;

            const resumeUrl = `/watch/${item.id}?${progress.episodeId ? `episode=${encodeURIComponent(progress.episodeId)}&` : ""}t=${Math.floor(progress.position || 0)}${progress.provider ? `&server=${encodeURIComponent(progress.provider)}` : ""}`;

            const detailHref =
              item.type === MediaType.MOVIE
                ? `/movies/${item.id}`
                : item.type === MediaType.ANIME
                  ? `/anime/${item.id}`
                  : `/tv/${item.id}`;

            const totalSecs = Math.max(0, Math.floor(progress.position || 0));
            const posHrs = Math.floor(totalSecs / 3600);
            const posMinsPart = Math.floor((totalSecs % 3600) / 60);
            const posSecsPart = totalSecs % 60;
            const posFormatted =
              posHrs > 0
                ? `${posHrs}:${posMinsPart.toString().padStart(2, "0")}:${posSecsPart.toString().padStart(2, "0")}`
                : `${posMinsPart}:${posSecsPart.toString().padStart(2, "0")}`;
            const durMins = Math.floor((progress.duration || (item.runtime ? item.runtime * 60 : 3600)) / 60);

            return (
              <div
                key={item.id}
                className="group relative flex flex-col rounded-lg overflow-hidden bg-[#111116] border border-white/10 hover:border-[#E2B788]/50 transition-all duration-300"
              >
                {/* Backdrop / Poster Image */}
                <Link href={resumeUrl} className="relative aspect-video w-full overflow-hidden bg-black block">
                  {item.backdrop || item.poster ? (
                    <Image
                      src={item.backdrop || item.poster || ""}
                      alt={item.title}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 768px) 100vw, 300px"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted">
                      <Play className="w-10 h-10" />
                    </div>
                  )}

                  {/* Play Overlay */}
                  <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-all flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center shadow-2xl transform group-hover:scale-110 transition-transform">
                      <Play className="w-5 h-5 text-black fill-black ml-0.5" />
                    </div>
                  </div>

                  {/* Type Badge */}
                  <div className="absolute top-2 left-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-black/75 text-white/90 backdrop-blur-md">
                      {item.type === MediaType.ANIME ? "Anime" : item.type === MediaType.SERIES ? "TV Show" : "Movie"}
                    </span>
                  </div>

                  {/* Remove Button */}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      removeProgress(item.id);
                    }}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/75 text-muted-foreground hover:text-red-400 hover:bg-black/90 transition-all cursor-pointer backdrop-blur-md opacity-0 group-hover:opacity-100"
                    title="Remove from history"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  {/* Progress bar at bottom of image */}
                  <div className="absolute bottom-0 left-0 right-0 p-1.5 bg-gradient-to-t from-black/90 to-transparent">
                    <ProgressBar value={progress.percentage} color="gold" />
                  </div>
                </Link>

                {/* Card Body */}
                <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-semibold text-foreground text-sm line-clamp-1 group-hover:text-[#E2B788] transition-colors">
                      {item.title}
                    </h3>
                    {episodeLabel && (
                      <p className="text-xs font-mono text-[#E2B788] font-medium mt-0.5 line-clamp-1">
                        {episodeLabel}
                        {progress.episodeTitle && progress.episodeTitle !== episodeLabel ? ` — ${progress.episodeTitle}` : ""}
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                      <Clock className="w-3 h-3 text-muted-foreground" />
                      <span className="font-mono text-zinc-300">{posFormatted}</span>
                      <span>/ {durMins}m</span>
                      <span>•</span>
                      <span>{Math.round(progress.percentage)}% watched</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                    <Link
                      href={resumeUrl}
                      className="flex-1 py-2 px-3 bg-[#F4F4F5] hover:bg-white text-[#08080B] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(244,244,245,0.18)] transition-all chamfer-cta"
                    >
                      <Play className="w-3.5 h-3.5 fill-[#08080B]" />
                      <span>Resume · {posFormatted}</span>
                    </Link>
                    <Link
                      href={detailHref}
                      className="py-1.5 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 hover:text-white text-xs font-medium transition-colors"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<PlayCircle className="w-8 h-8 text-accent" />}
          title="Nothing to continue"
          description="Start watching any movie, series, or anime and your progress will automatically sync here in real time."
        />
      )}
    </div>
  );
}
