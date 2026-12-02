"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Play, Star } from "lucide-react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { MediaPosterFallback } from "@/components/media/MediaPosterFallback";
import { cn } from "@/lib/utils";
import type { MediaItem, WatchProgress } from "@/providers/core/types";
import { MediaType } from "@/providers/core/types";

interface MediaCardProps {
  item: MediaItem;
  progress?: WatchProgress;
  showType?: boolean;
  directResume?: boolean;
  index?: number;
  className?: string;
}

const CHAMFER_CLIP =
  "polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))";

function formatWatchedTimestamp(seconds?: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function MediaCard({
  item,
  progress,
  showType,
  directResume = true,
  index,
  className,
}: MediaCardProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const rawSrc = item.poster || "";
  const hasValidPoster = Boolean(rawSrc && rawSrc !== failedSrc);

  const detailHref =
    item.type === MediaType.MOVIE
      ? `/movies/${item.id}`
      : item.type === MediaType.ANIME
        ? `/anime/${item.id}`
        : `/tv/${item.id}`;

  const watchHref = progress
    ? `/watch/${item.id}?${progress.episodeId ? `episode=${encodeURIComponent(progress.episodeId)}&` : ""}t=${Math.floor(progress.position || 0)}${progress.provider ? `&server=${encodeURIComponent(progress.provider)}` : ""}`
    : detailHref;

  const targetHref = progress && directResume ? watchHref : detailHref;

  const episodeLabel =
    progress?.seasonNumber && progress?.episodeNumber
      ? `S${progress.seasonNumber}:E${progress.episodeNumber}`
      : progress?.episodeNumber
        ? `Ep ${progress.episodeNumber}`
        : null;

  // Subtle alternating stepped cadence for horizontal showcases (PGR pillar inspired)
  const isStepped = typeof index === "number" && index % 2 === 1;

  return (
    <div
      className={cn(
        "group relative flex-shrink-0 w-[150px] sm:w-[168px] md:w-[184px] lg:w-[196px] pt-1.5 pb-1 select-none",
        isStepped && "md:translate-y-2",
        className
      )}
    >
      <Link href={targetHref} className="relative block">
        {/* Back Tilted Shadow Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 top-0.5 bottom-0.5 bg-[#151520] border border-[#E2B788]/20 -rotate-2 group-hover:-rotate-3 group-hover:border-[#E2B788]/45 transition-all duration-300"
        />

        {/* Outer Glowing Chamfered Rim Shell */}
        <div
          className="relative p-[1.5px] bg-gradient-to-b from-white/25 via-white/10 to-white/20 group-hover:from-[#E2B788] group-hover:via-[#E2B788]/55 group-hover:to-[#E2B788]/90 transition-all duration-300 shadow-[0_18px_40px_rgba(0,0,0,0.78)] group-hover:shadow-[0_24px_54px_rgba(0,0,0,0.94),0_0_28px_rgba(226, 183, 136,0.22)] group-hover:-translate-y-2"
          style={{ clipPath: CHAMFER_CLIP }}
        >
          <div
            className="relative aspect-[2/3.05] overflow-hidden bg-[#0D0D13]"
            style={{ clipPath: CHAMFER_CLIP }}
          >
            {/* Metallic Foil Sheen Sweep on Hover */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/[0.09] to-transparent skew-x-12"
            />
            {hasValidPoster ? (
              <Image
                src={rawSrc}
                alt={item.title}
                fill
                onError={() => setFailedSrc(rawSrc)}
                className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                sizes="(max-width: 768px) 165px, 196px"
              />
            ) : (
              <MediaPosterFallback
                title={item.title}
                type={item.type}
                year={item.year}
                genre={item.genres[0]?.name}
              />
            )}

            {/* Vertical Ghost Year Watermark along Right Edge */}
            {item.year && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2 top-9 z-10 text-[10px] font-mono font-bold tracking-[0.28em] text-white/35 group-hover:text-[#E2B788]/75 transition-colors select-none"
                style={{ writingMode: "vertical-rl" }}
              >
                {item.year}
              </span>
            )}

            {/* Top Left Type Pill */}
            {showType && (
              <div className="absolute top-2.5 left-2.5 z-20">
                <span className="text-[9px] font-mono font-bold uppercase tracking-widest px-1.5 py-0.5 rounded bg-[#08080B]/85 text-zinc-200 border border-white/15 backdrop-blur-md">
                  {item.type}
                </span>
              </div>
            )}

            {/* Top Right Episode Progress OR Rating Badge */}
            {episodeLabel ? (
              <div className="absolute top-2.5 right-3 z-20">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#08080B]/90 text-[#E2B788] border border-[#E2B788]/45 backdrop-blur-md">
                  {episodeLabel}
                </span>
              </div>
            ) : item.rating && item.rating > 0 ? (
              <div className="absolute top-2.5 right-3 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#08080B]/90 border border-[#E2B788]/45 text-[10px] font-mono font-bold text-[#E2B788] backdrop-blur-md">
                  <Star className="w-2.5 h-2.5 fill-[#E2B788]" />
                  {item.rating.toFixed(1)}
                </span>
              </div>
            ) : null}

            {/* Center White Play Circle on Hover */}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-300 z-20 pointer-events-none">
              <div className="w-11 h-11 rounded-full bg-[#F4F4F5] text-[#08080B] flex items-center justify-center shadow-[0_0_25px_rgba(244,244,245,0.35)] transform scale-75 group-hover:scale-100 transition-transform duration-300">
                <Play className="w-4 h-4 text-[#08080B] fill-[#08080B] ml-0.5" />
              </div>
              {progress && (
                <span className="text-[10px] font-mono font-bold text-[#E2B788] uppercase tracking-wider bg-[#08080B]/95 px-2.5 py-0.5 rounded border border-[#E2B788]/40">
                  Resume · {formatWatchedTimestamp(progress.position)}
                </span>
              )}
            </div>

            {/* Integrated Sleek Dark Nameplate Footer inside Chamfered Slab */}
            <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#060609] via-[#060609]/92 to-transparent pt-14 pb-3 px-3">
              {/* Thin glowing accent bar */}
              <div className="w-7 h-[2px] bg-[#E2B788]/75 group-hover:w-12 group-hover:bg-[#E2B788] transition-all duration-300 mb-1.5" />

              <h3 className="font-editorial font-bold text-[13px] sm:text-sm uppercase tracking-wide text-[#F4F4F5] group-hover:text-[#E2B788] transition-colors line-clamp-1">
                {item.title}
              </h3>

              <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 mt-0.5">
                {progress ? (
                  <span className="text-[#E2B788] font-semibold">
                    {episodeLabel ? `${episodeLabel} · ` : ""}
                    {formatWatchedTimestamp(progress.position)} watched
                  </span>
                ) : (
                  <>
                    {item.year && <span>{item.year}</span>}
                    {item.year && item.genres.length > 0 && (
                      <span className="text-white/30">·</span>
                    )}
                    {item.genres[0] && (
                      <span className="truncate">{item.genres[0].name}</span>
                    )}
                  </>
                )}
              </div>

              {progress && (
                <div className="mt-2">
                  <ProgressBar value={progress.percentage} color="gold" />
                </div>
              )}
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}
