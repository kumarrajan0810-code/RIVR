"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Film,
  Loader2,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  STREAMING_NETWORKS,
  getStreamingNetworkById,
} from "@/lib/networks";
import { MediaType, type MediaItem } from "@/providers/core/types";

interface SafeArtworkProps {
  primarySrc?: string | null;
  secondarySrc?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
}

function SafeArtwork({
  primarySrc,
  secondarySrc,
  alt,
  className,
  sizes,
}: SafeArtworkProps) {
  const [failedUrls, setFailedUrls] = useState<string[]>([]);

  const primary = primarySrc || null;
  const secondary =
    secondarySrc && secondarySrc !== primary ? secondarySrc : null;

  const activeSrc =
    primary && !failedUrls.includes(primary)
      ? primary
      : secondary && !failedUrls.includes(secondary)
        ? secondary
        : null;

  if (!activeSrc) {
    return (
      <div
        className={cn(
          "w-full h-full flex flex-col items-center justify-center p-3 text-center bg-gradient-to-br from-[#191926] via-[#101018] to-[#07070B]",
          className
        )}
      >
        <Film className="w-5 h-5 text-[#E2B788]/70 mb-1.5" />
        <span className="text-[11px] font-semibold text-zinc-200 line-clamp-2 leading-tight">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <Image
      src={activeSrc}
      alt={alt}
      fill
      sizes={sizes}
      className={className}
      onError={() => {
        setFailedUrls((prev) =>
          prev.includes(activeSrc) ? prev : [...prev, activeSrc]
        );
      }}
    />
  );
}

function getDetailHref(item: MediaItem): string {
  if (item.type === MediaType.MOVIE) return `/movies/${item.id}`;
  if (item.type === MediaType.ANIME) return `/anime/${item.id}`;
  return `/tv/${item.id}`;
}

const STAGE_CLIP =
  "polygon(18px 0, calc(100% - 18px) 0, 100% 18px, 100% calc(100% - 18px), calc(100% - 18px) 100%, 18px 100%, 0 calc(100% - 18px), 0 18px)";

export function StreamingNetworkRail() {
  const [activeId, setActiveId] = useState<string>(STREAMING_NETWORKS[0].id);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const railRef = useRef<HTMLDivElement>(null);

  const activeNetwork = getStreamingNetworkById(activeId);

  useEffect(() => {
    let active = true;

    async function loadNetworkItems() {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/media/networks?network=${activeNetwork.id}&type=all&page=1`
        );
        if (res.ok && active) {
          const data = await res.json();
          setItems(data.items || []);
        }
      } catch (err) {
        console.error("Failed to fetch streaming network items:", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadNetworkItems();
    return () => {
      active = false;
    };
  }, [activeNetwork.id]);

  // Reset carousel scroll to start whenever switching platforms
  useEffect(() => {
    if (railRef.current) {
      railRef.current.scrollTo({ left: 0, behavior: "auto" });
    }
  }, [activeId]);

  const showcasePanels = items.slice(0, 6);
  const carouselItems = items.slice(6);

  const scrollCarousel = (direction: "left" | "right") => {
    const el = railRef.current;
    if (!el) return;
    const distance = Math.max(320, el.clientWidth * 0.72);
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  return (
    <section
      aria-label={`Only on ${activeNetwork.name}`}
      className="relative w-full space-y-5"
    >
      {/* Dynamic Section Header & Pill Platform Switcher */}
      <div className="flex flex-col gap-4">
        <h2 className="font-editorial text-xl md:text-2xl font-black text-[#F4F4F5] tracking-tight">
          Only on {activeNetwork.name}
        </h2>

        {/* Segmented Dock Tabs with Official Logos */}
        <div className="flex items-center overflow-x-auto no-scrollbar">
          <div className="inline-flex items-center gap-1 bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.1] px-2 py-1 shadow-xl shadow-black/40 chamfer-dock">
            {STREAMING_NETWORKS.map((net) => {
              const isSelected = net.id === activeNetwork.id;
              return (
                <button
                  key={net.id}
                  type="button"
                  onClick={() => setActiveId(net.id)}
                  title={net.name}
                  aria-pressed={isSelected}
                  className={cn(
                    "shrink-0 h-10 sm:h-11 px-4 sm:px-5 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer",
                    isSelected
                      ? "bg-[#2C2C32] shadow-sm opacity-100"
                      : "opacity-60 hover:opacity-100 hover:bg-white/[0.04]"
                  )}
                >
                  <Image
                    src={net.logoSrc}
                    alt={net.name}
                    width={108}
                    height={32}
                    className={cn(
                      "h-4 sm:h-5 w-auto max-w-[88px] object-contain",
                      net.logoFilterClass
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Chamfered Showcase Box */}
      <div className="relative">
        {/* Outer Chamfered Accent Rim */}
        <div
          aria-hidden="true"
          className="absolute -inset-[1px] pointer-events-none bg-gradient-to-br from-white/[0.14] via-white/[0.08] to-white/[0.04]"
          style={{ clipPath: STAGE_CLIP }}
        />

        <div
          className="relative overflow-hidden bg-[#06060A] p-6 sm:p-8 lg:p-10"
          style={{ clipPath: STAGE_CLIP }}
        >
          {/* Ambient Brand Radial Glow */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-85"
            style={{ background: activeNetwork.glowBg }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_72%_45%,transparent_0%,#06060A_78%)]"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
            {/* Left Info & Official Logo */}
            <div className="lg:col-span-5 flex flex-col items-start space-y-5">
              <Image
                src={activeNetwork.logoSrc}
                alt={activeNetwork.name}
                width={280}
                height={96}
                priority
                className={cn(
                  "h-12 sm:h-16 md:h-[72px] w-auto max-w-[240px] object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)]",
                  activeNetwork.logoFilterClass
                )}
              />

              <p className="text-sm sm:text-[15px] text-zinc-300 leading-relaxed max-w-md">
                {activeNetwork.tagline}
              </p>

              {/* Primary CTA */}
              <div className="pt-1">
                <Link
                  href={`/networks/${activeNetwork.id}`}
                  className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#F4F4F5] hover:bg-white text-[#08080B] font-bold text-xs sm:text-sm uppercase tracking-wider shadow-[0_0_26px_rgba(244,244,245,0.22)] transition-all active:scale-[0.98] chamfer-cta"
                >
                  <span>View All</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Right: 6 Tall Vertical Split Strip Panels + Mirror Reflection */}
            <div className="lg:col-span-7">
              {loading ? (
                <div className="h-[250px] sm:h-[300px] lg:h-[330px] flex items-center justify-center rounded-xl bg-black/50 border border-white/[0.06]">
                  <Loader2 className="w-8 h-8 text-[#E2B788] animate-spin" />
                </div>
              ) : (
                <div className="relative">
                  {/* Top 6 Vertical Split Strips */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-2.5">
                    {showcasePanels.map((item) => (
                      <Link
                        key={item.id}
                        href={getDetailHref(item)}
                        className="group relative h-[200px] sm:h-[265px] lg:h-[300px] overflow-hidden rounded-[4px] bg-[#0B0B12] border border-white/[0.1] hover:border-white/40 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(0,0,0,0.9)]"
                      >
                        <SafeArtwork
                          primarySrc={item.poster || item.backdrop}
                          secondarySrc={item.backdrop || item.poster}
                          alt={item.title}
                          sizes="(max-width: 640px) 32vw, 12vw"
                          className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        />

                        {/* Deep Top & Bottom Edge Vignettes */}
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/35 via-transparent to-black/90"
                        />

                        {/* Bottom Compact Title & Rating Strip */}
                        <div className="absolute inset-x-0 bottom-0 p-2 flex flex-col gap-0.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#E2B788]">
                            <Star className="w-2.5 h-2.5 fill-[#E2B788] text-[#E2B788]" />
                            {(item.rating ?? 0).toFixed(1)}
                          </span>
                          <span className="text-[11px] font-semibold text-white leading-tight line-clamp-2 drop-shadow">
                            {item.title}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>

                  {/* Subtle Gloss Floor Reflection (mirroring panel bottoms) */}
                  <div
                    aria-hidden="true"
                    className="hidden sm:grid sm:grid-cols-6 gap-2.5 mt-1.5 h-9 overflow-hidden pointer-events-none select-none opacity-25 relative"
                  >
                    {showcasePanels.map((item) => (
                      <div
                        key={`reflect-${item.id}`}
                        className="relative h-full overflow-hidden rounded-[4px] -scale-y-100 blur-[1px]"
                      >
                        <SafeArtwork
                          primarySrc={item.poster || item.backdrop}
                          secondarySrc={item.backdrop || item.poster}
                          alt=""
                          sizes="12vw"
                          className="object-cover object-bottom"
                        />
                      </div>
                    ))}
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#06060A]/65 to-[#06060A]" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Non-Overlapping Remaining Titles Carousel */}
      {carouselItems.length > 0 && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm sm:text-base font-bold text-zinc-200 tracking-tight">
              More on {activeNetwork.name}
            </h3>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollCarousel("left")}
                aria-label="Scroll platform titles left"
                className="w-8 h-8 rounded-full bg-[#111118] hover:bg-[#1B1B26] border border-white/[0.1] flex items-center justify-center text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel("right")}
                aria-label="Scroll platform titles right"
                className="w-8 h-8 rounded-full bg-[#111118] hover:bg-[#1B1B26] border border-white/[0.1] flex items-center justify-center text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            ref={railRef}
            className="flex items-stretch gap-3.5 overflow-x-auto no-scrollbar scroll-smooth pb-2"
          >
            {carouselItems.map((item) => (
              <Link
                key={item.id}
                href={getDetailHref(item)}
                className="group relative shrink-0 w-[220px] sm:w-[250px] rounded-xl overflow-hidden bg-[#101016] border border-white/[0.08] hover:border-white/30 transition-all duration-300"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-[#0A0A0F]">
                  <SafeArtwork
                    primarySrc={item.backdrop || item.poster}
                    secondarySrc={item.poster || item.backdrop}
                    alt={item.title}
                    sizes="260px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0C0C12] via-transparent to-black/25"
                  />
                  <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md border border-white/10 inline-flex items-center gap-1 text-[10px] font-bold text-[#E2B788]">
                    <Star className="w-2.5 h-2.5 fill-[#E2B788] text-[#E2B788]" />
                    <span>{(item.rating ?? 0).toFixed(1)}</span>
                  </div>
                </div>

                <div className="p-3 space-y-1">
                  <p className="text-xs sm:text-[13px] font-bold text-white truncate transition-colors">
                    {item.title}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>
                      {item.type === MediaType.SERIES ? "Series" : "Movie"}
                      {item.year ? ` · ${item.year}` : ""}
                    </span>
                    {item.genres[0]?.name && (
                      <span className="truncate max-w-[110px] text-zinc-500">
                        {item.genres[0].name}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
