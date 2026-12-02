"use client";

import { useRef, useState, useCallback } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { MediaCard } from "./MediaCard";
import type { MediaItem, WatchProgress } from "@/providers/core/types";

interface MediaCarouselProps {
  title: string;
  subtitle?: string;
  items: MediaItem[];
  seeAllHref?: string;
  progressMap?: Map<string, WatchProgress>;
  showType?: boolean;
  className?: string;
}

export function MediaCarousel({
  title,
  subtitle,
  items,
  seeAllHref,
  progressMap,
  showType,
  className,
}: MediaCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  }, []);

  const scroll = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = el.clientWidth * 0.75;
    el.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
    setTimeout(checkScroll, 400);
  };

  if (items.length === 0) return null;

  return (
    <section className={cn("relative group/carousel", className)}>
      {/* Editorial Section Header */}
      <div className="flex items-end justify-between gap-4 mb-4 pb-2.5 border-b border-white/[0.06]">
        <div>
          <h2 className="font-editorial text-xl md:text-2xl font-black text-[#F4F4F5] tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
          )}
        </div>
        {seeAllHref && (
          <Link
            href={seeAllHref}
            className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wider text-muted-foreground hover:text-[#E2B788] transition-colors flex-shrink-0"
          >
            <span>See All</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Scroll Container */}
      <div className="relative -mx-1">
        {canScrollLeft && (
          <button
            onClick={() => scroll("left")}
            className="hidden sm:flex absolute left-2 top-1/2 -translate-y-8 z-20 w-9 h-9 rounded-lg items-center justify-center bg-[#08080B]/85 hover:bg-[#E2B788] text-white hover:text-[#08080B] border border-white/15 backdrop-blur-md opacity-0 group-hover/carousel:opacity-100 transition-all cursor-pointer shadow-xl"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className="flex gap-4 md:gap-5 overflow-x-auto no-scrollbar px-2.5 pt-3 pb-6 scroll-smooth"
        >
          {items.map((item, idx) => (
            <MediaCard
              key={item.id}
              item={item}
              index={idx}
              progress={progressMap?.get(item.id)}
              showType={showType}
            />
          ))}
        </div>

        {canScrollRight && (
          <button
            onClick={() => scroll("right")}
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-8 z-20 w-9 h-9 rounded-lg items-center justify-center bg-[#08080B]/85 hover:bg-[#E2B788] text-white hover:text-[#08080B] border border-white/15 backdrop-blur-md opacity-0 group-hover/carousel:opacity-100 transition-all cursor-pointer shadow-xl"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </section>
  );
}
