"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowUpRight, Sparkles, User } from "lucide-react";
import type { StarPerson } from "@/lib/stars";

export function StarPowerRail() {
  const [stars, setStars] = useState<StarPerson[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  };

  useEffect(() => {
    let isMounted = true;
    async function loadStars() {
      try {
        const res = await fetch("/api/media/stars");
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.stars) {
            setStars(data.stars);
            setTimeout(checkScroll, 300);
          }
        }
      } catch (err) {
        console.error("Failed to load star power:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadStars();
    return () => {
      isMounted = false;
    };
  }, []);

  const scroll = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = el.clientWidth * 0.75;
    el.scrollBy({ left: direction === "left" ? -amount : amount, behavior: "smooth" });
    setTimeout(checkScroll, 400);
  };

  return (
    <section className="space-y-4">
      {/* Header */}
      <div className="flex items-end justify-between pb-2.5 border-b border-white/[0.06]">
        <h2 className="font-editorial text-xl md:text-2xl font-black text-[#F4F4F5]">
          Star Power
        </h2>
        <Link
          href="/stars"
          className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wider text-muted-foreground hover:text-[#E2B788] transition-colors"
        >
          <span>View All</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Carousel */}
      <div className="relative group/carousel -mx-1">
        {canScrollLeft && (
          <button
            onClick={() => scroll("left")}
            className="hidden sm:flex absolute left-2 top-1/2 -translate-y-6 z-20 w-9 h-9 rounded-lg items-center justify-center bg-[#08080B]/85 hover:bg-[#E2B788] text-white hover:text-[#08080B] border border-white/15 backdrop-blur-md opacity-0 group-hover/carousel:opacity-100 transition-all cursor-pointer"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className="flex gap-4 md:gap-5 overflow-x-auto no-scrollbar scroll-smooth px-2.5 pt-3 pb-4"
        >
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex-shrink-0 w-[145px] sm:w-[165px] md:w-[185px] aspect-[2/3] rounded-lg bg-[#111116] animate-pulse"
              />
            ))
          ) : (
            stars.map((star) => (
              <Link
                key={star.id}
                href={`/stars/${star.id}`}
                className="group relative flex-shrink-0 w-[150px] sm:w-[168px] md:w-[186px] pt-1.5 pb-1 select-none block"
              >
                {/* Back Tilted Shadow Layer */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-1 top-1 bottom-1 bg-[#151520] border border-[#E2B788]/20 -rotate-2 group-hover:-rotate-3 group-hover:border-[#E2B788]/45 transition-all duration-300"
                />
                <div
                  className="relative p-[1.5px] bg-gradient-to-b from-white/25 via-white/10 to-white/20 group-hover:from-[#E2B788] group-hover:via-[#E2B788]/55 group-hover:to-[#E2B788]/90 transition-all duration-300 shadow-[0_18px_40px_rgba(0,0,0,0.78)] group-hover:shadow-[0_24px_54px_rgba(0,0,0,0.94),0_0_28px_rgba(226, 183, 136,0.22)] group-hover:-translate-y-2"
                  style={{
                    clipPath:
                      "polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))",
                  }}
                >
                  <div
                    className="relative aspect-[2/3.05] overflow-hidden bg-[#0D0D13]"
                    style={{
                      clipPath:
                        "polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))",
                    }}
                  >
                    {/* Metallic Foil Sheen Sweep on Hover */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-20 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/[0.09] to-transparent skew-x-12"
                    />
                    {star.image && !failedImages[star.id] ? (
                      <Image
                        src={star.image}
                        alt={star.name}
                        fill
                        className="object-cover object-top transition-transform duration-700 group-hover:scale-105"
                        sizes="(max-width: 768px) 165px, 186px"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [star.id]: true }))
                        }
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#14141C] text-zinc-600">
                        <User className="w-12 h-12 opacity-60" />
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-[#060609] via-[#060609]/35 to-transparent opacity-95 group-hover:opacity-85 transition-opacity" />

                    {/* Subtle bottom nameplate strip */}
                    <div className="absolute bottom-0 inset-x-0 p-3 z-10 bg-gradient-to-t from-[#060609] via-[#060609]/90 to-transparent pt-10">
                      <div className="w-6 h-[2px] bg-[#E2B788]/75 group-hover:w-10 group-hover:bg-[#E2B788] transition-all duration-300 mb-1.5" />
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-[#E2B788]">
                          {star.role}
                        </span>
                        <Sparkles className="w-2.5 h-2.5 text-[#E2B788] opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <h3 className="font-editorial font-bold uppercase tracking-wide text-sm text-[#F4F4F5] group-hover:text-[#E2B788] leading-snug transition-colors truncate mt-0.5">
                        {star.name}
                      </h3>
                      <p className="text-[10px] font-mono text-zinc-400 line-clamp-1">
                        {star.knownFor}
                      </p>
                    </div>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>

        {canScrollRight && (
          <button
            onClick={() => scroll("right")}
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-6 z-20 w-9 h-9 rounded-lg items-center justify-center bg-[#08080B]/85 hover:bg-[#E2B788] text-white hover:text-[#08080B] border border-white/15 backdrop-blur-md opacity-0 group-hover/carousel:opacity-100 transition-all cursor-pointer"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </section>
  );
}
