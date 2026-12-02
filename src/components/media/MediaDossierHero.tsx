"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { MediaItem } from "@/providers/core/types";
import { ChevronLeft, Play, RotateCcw, Plus, Check, Star } from "lucide-react";

interface MediaDossierHeroProps {
  item: MediaItem;
  backHref: string;
  backLabel: string;
  eyebrowLabel?: string;
  playHref: string;
  playLabel: string;
  resumeMinutes?: number;
  startOverHref?: string;
  startOverLabel?: string;
  inList: boolean;
  onToggleList: () => void;
  castAnchorId?: string;
  secondaryAnchorId?: string;
  secondaryAnchorLabel?: string;
}

function formatRuntime(minutes?: number): string | null {
  if (!minutes || minutes <= 0) return null;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function MediaDossierHero({
  item,
  backHref,
  backLabel,
  playHref,
  playLabel,
  resumeMinutes,
  startOverHref,
  startOverLabel,
  inList,
  onToggleList,
}: MediaDossierHeroProps) {
  const router = useRouter();
  const backdropUrl = item.backdrop || item.poster;
  const rating = item.rating ?? 0;

  const runtimeLabel =
    item.type === "movie"
      ? formatRuntime(item.runtime)
      : item.totalSeasons
        ? `${item.totalSeasons} ${item.totalSeasons === 1 ? "Season" : "Seasons"}`
        : item.totalEpisodes
          ? `${item.totalEpisodes} Episodes`
          : null;

  const genresText = item.genres
    .slice(0, 3)
    .map((g) => g.name)
    .join(" · ");

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(backHref);
    }
  };

  return (
    <section className="relative w-full min-h-[72vh] lg:h-[82vh] max-h-[820px] flex flex-col justify-between overflow-hidden bg-[#08080B]">
      {/* Full-Bleed Atmospheric Backdrop */}
      <div className="absolute inset-0 pointer-events-none select-none">
        {backdropUrl && (
          <Image
            src={backdropUrl}
            alt={item.title}
            fill
            priority
            className="object-cover object-[50%_20%]"
            sizes="100vw"
          />
        )}
        {/* Smooth Bottom & Left Readability Vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(8,8,11,0.4) 0%, rgba(8,8,11,0.12) 38%, rgba(8,8,11,0.85) 78%, #08080B 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(8,8,11,0.88) 0%, rgba(8,8,11,0.48) 44%, transparent 78%)",
          }}
        />
      </div>

      {/* Top Left: Single Clean Circular Back Button */}
      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 pt-6 sm:pt-8">
        <button
          type="button"
          onClick={handleBack}
          aria-label={backLabel}
          title={backLabel}
          className="w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 border border-white/15 backdrop-blur-md flex items-center justify-center text-white transition-all hover:scale-105 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      {/* Bottom Left: Clean Cinematic Title, Metadata, Summary & Action Buttons */}
      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 pb-10 sm:pb-12 pt-16">
        <div className="max-w-2xl space-y-3.5">
          {/* Primary Title */}
          <h1 className="font-editorial font-black uppercase tracking-tight leading-[0.95] text-4xl sm:text-5xl lg:text-6xl text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)]">
            {item.title}
          </h1>

          {/* Compact Single-Row Metadata */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-medium text-zinc-200">
            {rating > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold text-white">
                <Star className="w-3.5 h-3.5 fill-[#E2B788] text-[#E2B788]" />
                <span>{rating.toFixed(1)}</span>
              </span>
            )}
            {rating > 0 && (item.year || runtimeLabel) && (
              <span className="text-zinc-500">·</span>
            )}
            {item.year && <span>{item.year}</span>}
            {item.year && runtimeLabel && <span className="text-zinc-500">·</span>}
            {runtimeLabel && <span>{runtimeLabel}</span>}
            {item.status && (
              <span className="ml-0.5 px-2 py-0.5 rounded border border-white/25 bg-black/35 text-[11px] font-medium text-zinc-200">
                {item.status}
              </span>
            )}
          </div>

          {/* Genres Line */}
          {genresText && (
            <p className="text-xs sm:text-sm font-medium text-zinc-300/90">
              {genresText}
            </p>
          )}

          {/* Clean Synopsis */}
          {item.overview && (
            <p className="text-sm sm:text-[15px] text-zinc-300/90 leading-relaxed line-clamp-3 max-w-xl">
              {item.overview}
            </p>
          )}

          {/* Action Buttons Row */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={playHref}
              className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#F4F4F5] hover:bg-white text-[#08080B] font-bold text-sm uppercase tracking-wider shadow-[0_0_26px_rgba(244,244,245,0.22)] transition-all active:scale-[0.98] chamfer-cta"
            >
              <Play className="w-4 h-4 fill-[#08080B]" />
              <span>{playLabel}</span>
              {typeof resumeMinutes === "number" && resumeMinutes > 0 && (
                <span className="text-xs font-mono font-semibold text-zinc-600 border-l border-zinc-300 pl-2">
                  {resumeMinutes}m
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={onToggleList}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white/[0.14] hover:bg-white/[0.22] border border-white/15 text-white font-semibold text-sm backdrop-blur-md transition-all cursor-pointer"
            >
              {inList ? (
                <Check className="w-4 h-4 text-[#E2B788]" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>{inList ? "In My List" : "Add to List"}</span>
            </button>

            {startOverHref && startOverLabel && (
              <Link
                href={startOverHref}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/[0.1] hover:bg-white/[0.18] border border-white/15 text-zinc-200 font-semibold text-sm backdrop-blur-md transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{startOverLabel}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
