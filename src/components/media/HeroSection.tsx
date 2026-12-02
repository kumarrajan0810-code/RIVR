"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useSyncExternalStore } from "react";
import {
  Play,
  Plus,
  Info,
  Check,
  Pause,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn, formatRuntime } from "@/lib/utils";
import { useWatchlistStore } from "@/stores/watchlistStore";
import { useHistoryStore } from "@/stores/historyStore";
import type { MediaItem } from "@/providers/core/types";
import { MediaType } from "@/providers/core/types";

const emptySubscribe = () => () => {};

interface HeroSectionProps {
  items: MediaItem[];
  onAddToList?: (item: MediaItem) => void;
  isInWatchlist?: (id: string) => boolean;
}

function getDetailHref(item: MediaItem): string {
  if (item.type === MediaType.MOVIE) return `/movies/${item.id}`;
  if (item.type === MediaType.ANIME) return `/anime/${item.id}`;
  return `/tv/${item.id}`;
}

export function HeroSection({ items, onAddToList, isInWatchlist }: HeroSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const { toggleItem, isInList: checkInList } = useWatchlistStore();
  const historyItems = useHistoryStore((state) => state.items);
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const item = items[activeIndex];

  useEffect(() => {
    if (items.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIsTransitioning(true);
      setTimeout(() => {
        setActiveIndex((i) => (i + 1) % items.length);
        setIsTransitioning(false);
      }, 280);
    }, 8000);
    return () => clearInterval(timer);
  }, [items.length, paused]);

  const jumpToSlide = (idx: number) => {
    const normalized = ((idx % items.length) + items.length) % items.length;
    if (normalized === activeIndex) return;
    setIsTransitioning(true);
    setTimeout(() => {
      setActiveIndex(normalized);
      setIsTransitioning(false);
    }, 200);
  };

  if (!item) return null;

  const detailHref = getDetailHref(item);
  const inList = isInWatchlist ? isInWatchlist(item.id) : checkInList(item.id);
  const savedItem = isClient ? historyItems.find((h) => h.id === item.id) : undefined;
  const savedProgress = savedItem?.progress;
  const hasSavedProgress = Boolean(savedProgress && savedProgress.position > 0);
  const watchHref = hasSavedProgress
    ? `/watch/${item.id}?${savedProgress?.episodeId ? `episode=${encodeURIComponent(savedProgress.episodeId)}&` : ""}t=${Math.floor(savedProgress!.position)}${savedProgress?.provider ? `&server=${encodeURIComponent(savedProgress.provider)}` : ""}`
    : `/watch/${item.id}`;
  const watchCtaLabel = hasSavedProgress
    ? savedProgress?.seasonNumber && savedProgress?.episodeNumber
      ? `Resume S${savedProgress.seasonNumber}:E${savedProgress.episodeNumber}`
      : "Resume"
    : "Watch Now";

  const handleToggleTarget = (target: MediaItem) => {
    if (onAddToList && target.id === item.id) onAddToList(target);
    else toggleItem(target);
  };

  return (
    <section className="relative w-full min-h-[580px] lg:h-[82vh] max-h-[820px] flex items-end overflow-hidden border-b border-white/[0.08]">
      {/* Full Unobstructed Backdrop Artwork */}
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-700 pointer-events-none",
          isTransitioning ? "opacity-25" : "opacity-100"
        )}
      >
        {item.backdrop || item.poster ? (
          <Image
            src={item.backdrop || item.poster!}
            alt={item.title}
            fill
            className="object-cover object-top scale-[1.01] brightness-[0.82]"
            priority
            sizes="100vw"
          />
        ) : (
          <div className="w-full h-full bg-[#0A0A0F]" />
        )}
      </div>

      {/* Natural Left & Bottom Readability Gradients (Right Side Open for Full Artwork) */}
      <div className="hero-gradient absolute inset-0 pointer-events-none" />
      <div className="hero-gradient-bottom absolute inset-0 pointer-events-none" />

      {/* Right Minimal Slide Rail */}
      {items.length > 1 && (
        <div className="hidden md:flex flex-col items-center gap-2 absolute right-4 sm:right-6 lg:right-10 top-1/2 -translate-y-1/2 z-20 select-none">
          {items.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => jumpToSlide(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={cn(
                "w-1 transition-all cursor-pointer rounded-full",
                idx === activeIndex
                  ? "h-8 bg-[#E2B788]"
                  : "h-2 bg-white/30 hover:bg-white/65"
              )}
            />
          ))}
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="mt-1 p-1 text-zinc-300 hover:text-[#E2B788] transition-colors cursor-pointer"
            title={paused ? "Resume rotation" : "Pause rotation"}
          >
            {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
          </button>
        </div>
      )}

      {/* Main Open Hero Content (Left Side Only so Artwork Breathes) */}
      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 pt-28 pb-10 sm:pb-12">
        <div
          className={cn(
            "max-w-2xl space-y-4 transition-all duration-500",
            isTransitioning ? "opacity-0 translate-y-2" : "opacity-100 translate-y-0"
          )}
        >
          {/* Compact Metadata Line */}
          <div className="flex items-center flex-wrap gap-2 text-xs font-medium text-zinc-200">
            {item.rating && item.rating > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#E2B788]/15 border border-[#E2B788]/40 text-[#E2B788] font-bold">
                ★ {item.rating.toFixed(1)}
              </span>
            )}
            {item.year && (
              <span className="px-2.5 py-0.5 rounded bg-black/45 border border-white/15 backdrop-blur-md">
                {item.year}
              </span>
            )}
            {item.runtime && (
              <span className="px-2.5 py-0.5 rounded bg-black/45 border border-white/15 backdrop-blur-md">
                {formatRuntime(item.runtime)}
              </span>
            )}
            {item.genres.slice(0, 3).map((genre) => (
              <span
                key={genre.id}
                className="px-2.5 py-0.5 rounded bg-black/35 border border-white/10 text-zinc-300 backdrop-blur-md"
              >
                {genre.name}
              </span>
            ))}
          </div>

          {/* Kinetic Bold Title */}
          <h1 className="font-editorial font-black uppercase text-4xl sm:text-5xl xl:text-[4rem] leading-[0.95] tracking-tight text-[#F4F4F5] -skew-x-6 origin-left drop-shadow-[0_8px_30px_rgba(0,0,0,0.85)] line-clamp-2">
            {item.title}
          </h1>

          {/* Clean Synopsis */}
          <p className="text-sm sm:text-[15px] text-zinc-200/95 leading-relaxed line-clamp-3 max-w-xl drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            {item.overview}
          </p>

          {/* Clean Action Buttons + Discreet Slide Arrows */}
          <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
            <div className="flex items-center flex-wrap gap-3">
              <Link href={watchHref}>
                <button
                  type="button"
                  className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#F4F4F5] hover:bg-white text-[#08080B] font-bold text-sm uppercase tracking-wider transition-all shadow-[0_0_26px_rgba(244,244,245,0.22)] cursor-pointer active:scale-[0.98]"
                  style={{
                    clipPath:
                      "polygon(0 0, 100% 0, 100% calc(100% - 9px), calc(100% - 9px) 100%, 9px 100%, 0 calc(100% - 9px))",
                  }}
                >
                  <Play className="w-4 h-4 fill-[#08080B] text-[#08080B]" />
                  <span>{watchCtaLabel}</span>
                </button>
              </Link>

              <button
                type="button"
                onClick={() => handleToggleTarget(item)}
                className={cn(
                  "inline-flex items-center gap-2 px-4 py-3 rounded-lg border text-xs sm:text-sm font-semibold uppercase tracking-wider transition-all backdrop-blur-md cursor-pointer",
                  inList
                    ? "bg-[#E2B788]/15 border-[#E2B788]/50 text-[#E2B788]"
                    : "bg-black/55 hover:bg-[#191924] border-white/15 text-[#F4F4F5]"
                )}
              >
                {inList ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>{inList ? "In Vault" : "My List"}</span>
              </button>

              <Link
                href={detailHref}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-black/55 hover:bg-[#191924] border border-white/15 text-zinc-200 hover:text-[#E2B788] text-xs sm:text-sm font-semibold uppercase tracking-wider transition-all backdrop-blur-md"
              >
                <Info className="w-4 h-4" />
                <span>More Info</span>
              </Link>
            </div>
          </div>

          {/* Mobile Slide Dots */}
          {items.length > 1 && (
            <div className="flex md:hidden items-center gap-2 pt-2">
              {items.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => jumpToSlide(idx)}
                  className={cn(
                    "h-1 rounded-full transition-all cursor-pointer",
                    idx === activeIndex ? "w-7 bg-[#E2B788]" : "w-2 bg-white/30"
                  )}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Discreet Bottom-Right Slide Switcher Arrows (keeps full backdrop completely open) */}
      {items.length > 1 && (
        <div className="hidden md:flex items-center gap-2 absolute right-4 sm:right-6 lg:right-10 bottom-10 z-20">
          <button
            type="button"
            onClick={() => jumpToSlide(activeIndex - 1)}
            aria-label="Previous"
            className="w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 border border-white/15 hover:border-[#E2B788]/60 text-zinc-200 hover:text-[#E2B788] flex items-center justify-center backdrop-blur-md transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => jumpToSlide(activeIndex + 1)}
            aria-label="Next"
            className="w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 border border-white/15 hover:border-[#E2B788]/60 text-zinc-200 hover:text-[#E2B788] flex items-center justify-center backdrop-blur-md transition-all cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
}
