"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  Sparkles,
  ChevronUp,
  ChevronDown,
  Film,
  Tv,
  Plus,
  Check,
  BellRing,
  ArrowUpRight,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { useWatchlistStore } from "@/stores/watchlistStore";
import { MediaType, type MediaItem } from "@/providers/core/types";
import Earth from "@/components/ui/globe";

type UpcomingType = "all" | "movie" | "drama" | "anime";

interface UpcomingSectionProps {
  className?: string;
}

const WHEEL_SLOTS = 8;
const STEP_DEG = 360 / WHEEL_SLOTS;

// Exact SVG curved annular cinema sector centered at (380, 380), spanning 159.8deg..200.2deg
const SECTOR_PATH =
  "M 62.76 496.69 A 338 338 0 0 1 62.76 263.31 L 220.49 321.25 A 170 170 0 0 0 220.49 438.75 Z";

const SECTION_CHAMFER_CLIP =
  "polygon(0 0, calc(100% - 28px) 0, 100% 28px, 100% 100%, 28px 100%, 0 calc(100% - 28px))";

const POSTER_CHAMFER_CLIP =
  "polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))";

function getDetailHref(item: MediaItem): string {
  if (item.type === MediaType.MOVIE) return `/movies/${item.id}`;
  if (item.type === MediaType.ANIME) return `/anime/${item.id}`;
  return `/tv/${item.id}`;
}

function UpcomingFullBackground({ item }: { item: MediaItem }) {
  const [backdropFailed, setBackdropFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  const src =
    !backdropFailed && item.backdrop
      ? item.backdrop
      : !posterFailed && item.poster
        ? item.poster
        : null;

  if (!src) return null;

  return (
    <Image
      src={src}
      alt={item.title}
      fill
      onError={() => {
        if (!backdropFailed && item.backdrop) setBackdropFailed(true);
        else setPosterFailed(true);
      }}
      className="object-cover object-center opacity-55 brightness-90 transition-all duration-700"
      sizes="100vw"
    />
  );
}

function SvgReelSlotImage({
  title,
  poster,
  backdrop,
  isFocused,
}: {
  title: string;
  poster?: string | null;
  backdrop?: string | null;
  isFocused: boolean;
}) {
  const [posterFailed, setPosterFailed] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);

  const imgHref =
    !posterFailed && poster
      ? poster
      : !backdropFailed && backdrop
        ? backdrop
        : "";

  if (!imgHref) {
    return (
      <text
        x="132"
        y="384"
        textAnchor="middle"
        fill={isFocused ? "#E2B788" : "#A1A1AA"}
        fontSize="13"
        fontWeight="800"
        letterSpacing="1"
      >
        {title.slice(0, 14).toUpperCase()}
      </text>
    );
  }

  return (
    <image
      href={imgHref}
      x="40"
      y="255"
      width="185"
      height="250"
      preserveAspectRatio="xMidYMid slice"
      opacity={isFocused ? 1 : 0.68}
      onError={() => {
        if (!posterFailed && poster) setPosterFailed(true);
        else setBackdropFailed(true);
      }}
    />
  );
}

function FeaturedUpcomingPoster({ item }: { item: MediaItem }) {
  const [posterFailed, setPosterFailed] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);

  const src =
    !posterFailed && item.poster
      ? item.poster
      : !backdropFailed && item.backdrop
        ? item.backdrop
        : null;

  return (
    <Link
      href={getDetailHref(item)}
      className="group/poster relative block w-[190px] sm:w-[225px] xl:w-[250px] shrink-0 select-none"
    >
      {/* Back Tilted Shadow Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1.5 top-1 bottom-1 bg-[#151520] border border-[#E2B788]/25 -rotate-2 group-hover/poster:-rotate-3 group-hover/poster:border-[#E2B788]/55 transition-all duration-300"
      />

      {/* Glowing Chamfered Key Art Poster */}
      <div
        className="relative p-[1.5px] bg-gradient-to-b from-[#E2B788]/70 via-white/20 to-[#E2B788]/60 shadow-[0_22px_50px_rgba(0,0,0,0.85),0_0_30px_rgba(226, 183, 136,0.16)] transition-transform duration-300 group-hover/poster:-translate-y-1.5"
        style={{ clipPath: POSTER_CHAMFER_CLIP }}
      >
        <div
          className="relative aspect-[2/3] overflow-hidden bg-[#0E0E15]"
          style={{ clipPath: POSTER_CHAMFER_CLIP }}
        >
          {/* Metallic Foil Sheen Sweep on Hover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 -translate-x-full group-hover/poster:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/[0.1] to-transparent skew-x-12"
          />

          {src ? (
            <Image
              src={src}
              alt={item.title}
              fill
              onError={() => {
                if (!posterFailed && item.poster) setPosterFailed(true);
                else setBackdropFailed(true);
              }}
              className="object-cover object-top transition-transform duration-500 group-hover/poster:scale-105"
              sizes="260px"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#191925] to-[#0B0B10]">
              <CalendarClock className="w-8 h-8 text-[#E2B788]/60 mb-2" />
              <span className="font-editorial font-black uppercase text-sm text-zinc-200 line-clamp-2">
                {item.title}
              </span>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#08080B]/60 via-transparent to-transparent pointer-events-none" />
        </div>
      </div>
    </Link>
  );
}

export function UpcomingSection({ className }: UpcomingSectionProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<UpcomingType>("all");
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [stepPosition, setStepPosition] = useState(0);
  const [manualTick, setManualTick] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [nowMs] = useState(() => Date.now());
  const lastWheelMsRef = useRef(0);

  const { isInList, toggleItem } = useWatchlistStore();

  useEffect(() => {
    async function fetchUpcoming() {
      setLoading(true);
      try {
        const res = await fetch(`/api/media/upcoming?type=${filter}`);
        if (res.ok) {
          const data = await res.json();
          setItems(data.items || []);
          setStepPosition(0);
        }
      } catch (err) {
        console.error("Failed to fetch upcoming items:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchUpcoming();
  }, [filter]);

  const totalItems = items.length;
  const activeItemIndex =
    totalItems > 0 ? ((stepPosition % totalItems) + totalItems) % totalItems : 0;
  const currentItem = items[activeItemIndex];
  const inList = currentItem ? isInList(currentItem.id) : false;

  const stepWheel = (delta: number) => {
    if (totalItems === 0) return;
    setStepPosition((prev) => prev + delta);
    setManualTick((t) => t + 1);
  };

  // Continuous 15-second auto-carousel loop (pauses cleanly on hover, never stalls)
  useEffect(() => {
    if (loading || totalItems <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setStepPosition((prev) => prev + 1);
    }, 15000);
    return () => clearInterval(interval);
  }, [loading, totalItems, isPaused, manualTick]);

  const handleWheelScroll = (e: React.WheelEvent<HTMLDivElement>) => {
    const absDelta = Math.max(Math.abs(e.deltaY), Math.abs(e.deltaX));
    if (absDelta < 10) return;

    const now = performance.now();
    if (now - lastWheelMsRef.current < 160) return;
    lastWheelMsRef.current = now;

    const dir = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    stepWheel(dir > 0 ? 1 : -1);
  };

  const releaseStr = currentItem?.releaseDate
    ? formatDate(currentItem.releaseDate)
    : currentItem?.year
      ? `${currentItem.year}`
      : "Coming Soon";

  const rawDaysDiff = currentItem?.releaseDate
    ? Math.ceil(
        (new Date(currentItem.releaseDate).getTime() - nowMs) / (1000 * 60 * 60 * 24)
      )
    : null;

  const countdownLabel =
    rawDaysDiff !== null && Number.isFinite(rawDaysDiff) && rawDaysDiff > 0
      ? `${rawDaysDiff} Days Left`
      : currentItem?.year
        ? String(currentItem.year)
        : "Upcoming";

  const filterTabs: { id: UpcomingType; label: string; icon: React.ReactNode }[] = [
    { id: "all", label: "All", icon: <CalendarClock className="w-3.5 h-3.5" /> },
    { id: "movie", label: "Movies", icon: <Film className="w-3.5 h-3.5" /> },
    { id: "drama", label: "Dramas", icon: <Tv className="w-3.5 h-3.5" /> },
    { id: "anime", label: "Anime", icon: <Sparkles className="w-3.5 h-3.5" /> },
  ];

  return (
    <section className={cn("relative py-2", className)}>
      {/* Top Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5 pb-3 border-b border-white/[0.06]">
        <h2 className="font-editorial text-2xl md:text-3xl font-black text-[#F4F4F5]">
          Coming Soon
        </h2>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.1] px-2 py-1 shadow-xl shadow-black/40 chamfer-dock">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer",
                filter === tab.id
                  ? "bg-[#2C2C32] text-white shadow-sm"
                  : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
              )}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Stylish Chamfered Container covering Full Movie/Series Background */}
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="p-[1.5px] bg-gradient-to-br from-[#E2B788]/50 via-white/15 to-[#E2B788]/40 shadow-[0_30px_80px_rgba(0,0,0,0.85)]"
        style={{ clipPath: SECTION_CHAMFER_CLIP }}
      >
        <div
          className="relative bg-[#08080B] overflow-hidden min-h-[500px] lg:h-[580px]"
          style={{ clipPath: SECTION_CHAMFER_CLIP }}
        >
          {/* Full-Stage Resized Movie / Series Artwork Background */}
          {currentItem && (
            <div className="absolute inset-0 pointer-events-none select-none">
              <UpcomingFullBackground key={currentItem.id} item={currentItem} />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(95deg, rgba(8,8,11,0.92) 0%, rgba(8,8,11,0.74) 44%, rgba(8,8,11,0.45) 75%, rgba(8,8,11,0.75) 100%)",
                }}
              />
            </div>
          )}

          {/* Subtle Diagonal Corner Brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-[#E2B788]/65 z-20"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-[#E2B788]/65 z-20"
          />

          {loading ? (
            <div className="h-[520px] flex items-center justify-center relative z-10">
              <div className="w-10 h-10 rounded-full border-2 border-[#E2B788]/30 border-t-[#E2B788] animate-spin" />
            </div>
          ) : !currentItem ? (
            <div className="h-[340px] flex items-center justify-center text-muted-foreground text-sm relative z-10">
              No upcoming releases found in this category.
            </div>
          ) : (
            <div
              onWheel={handleWheelScroll}
              className="relative z-10 w-full h-full min-h-[500px] lg:h-[580px] flex items-center"
            >
              {/* LEFT STAGE: Hero-Style Prominent Big Poster + Essential Details */}
              <div className="w-full lg:w-[54%] xl:w-[56%] p-6 sm:p-10 xl:pl-12 flex flex-col sm:flex-row items-center gap-6 sm:gap-7 relative z-20">
                <FeaturedUpcomingPoster
                  key={currentItem.id}
                  item={currentItem}
                />

                <div className="min-w-0 flex-1 space-y-4 text-center sm:text-left">
                  <div className="flex items-center justify-center sm:justify-start flex-wrap gap-2 text-xs font-mono">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E2B788]/15 border border-[#E2B788]/45 text-[#E2B788] font-bold backdrop-blur-md">
                      <BellRing className="w-3 h-3" />
                      {releaseStr}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-black/55 border border-white/15 text-zinc-200 font-semibold backdrop-blur-md">
                      {countdownLabel}
                    </span>
                  </div>

                  <h3 className="font-editorial font-black uppercase tracking-tight leading-[0.95] text-3xl sm:text-4xl xl:text-[2.65rem] text-[#F4F4F5] -skew-x-6 origin-left line-clamp-2 drop-shadow-[0_6px_22px_rgba(0,0,0,0.9)]">
                    {currentItem.title}
                  </h3>

                  {currentItem.genres.length > 0 && (
                    <div className="flex flex-wrap justify-center sm:justify-start gap-1.5">
                      {currentItem.genres.slice(0, 3).map((g) => (
                        <span
                          key={g.id}
                          className="px-2.5 py-0.5 rounded bg-black/55 border border-white/15 text-[11px] font-semibold uppercase tracking-wider text-zinc-200 backdrop-blur-md"
                        >
                          {g.name}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="text-sm text-zinc-200 leading-relaxed line-clamp-3 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                    {currentItem.overview}
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
                    <Link
                      href={getDetailHref(currentItem)}
                      className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#F4F4F5] hover:bg-white text-[#08080B] font-bold text-xs uppercase tracking-wider shadow-[0_0_24px_rgba(244,244,245,0.22)] transition-transform hover:scale-105"
                      style={{
                        clipPath:
                          "polygon(0 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px))",
                      }}
                    >
                      <span>View Details</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => toggleItem(currentItem)}
                      className={cn(
                        "inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer backdrop-blur-md",
                        inList
                          ? "bg-[#E2B788]/15 border-[#E2B788]/60 text-[#E2B788]"
                          : "bg-black/60 hover:bg-[#191924] border-white/15 text-zinc-200"
                      )}
                    >
                      {inList ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Plus className="w-3.5 h-3.5 text-[#E2B788]" />
                      )}
                      <span>{inList ? "In Wishlist" : "Remind Me"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Gaming Up/Down Stepper Perched Right On the Wheel's Rim Edge */}
              <div className="hidden lg:flex flex-col items-center gap-1.5 absolute lg:right-[456px] xl:right-[476px] top-1/2 -translate-y-1/2 z-40">
                <button
                  type="button"
                  onClick={() => stepWheel(-1)}
                  aria-label="Previous release"
                  className="group/arrow w-8 h-9 p-[1.5px] bg-gradient-to-b from-[#E2B788]/80 to-white/25 hover:from-[#E2B788] hover:to-[#F4F4F5] transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer shadow-[0_8px_20px_rgba(0,0,0,0.85)]"
                  style={{
                    clipPath:
                      "polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)",
                  }}
                >
                  <span
                    className="w-full h-full bg-[#101018] group-hover/arrow:bg-[#E2B788] text-[#E2B788] group-hover/arrow:text-[#08080B] flex items-center justify-center pt-0.5 transition-colors"
                    style={{
                      clipPath:
                        "polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)",
                    }}
                  >
                    <ChevronUp className="w-3.5 h-3.5 stroke-[2.75]" />
                  </span>
                </button>

                {/* Diamond Pointer Mounted On Wheel Rim */}
                <div className="relative flex items-center justify-center my-0.5 pointer-events-none">
                  <span className="w-4 h-4 rotate-45 border border-[#E2B788] flex items-center justify-center bg-[#09090E] shadow-[0_0_16px_rgba(226, 183, 136,0.5)]">
                    <span className="w-2 h-2 bg-[#E2B788]" />
                  </span>
                  <span className="absolute left-3.5 w-3.5 h-[2px] bg-[#E2B788]" />
                </div>

                <button
                  type="button"
                  onClick={() => stepWheel(1)}
                  aria-label="Next release"
                  className="group/arrow w-8 h-9 p-[1.5px] bg-gradient-to-t from-[#E2B788]/80 to-white/25 hover:from-[#E2B788] hover:to-[#F4F4F5] transition-all duration-200 hover:translate-y-0.5 active:scale-95 cursor-pointer shadow-[0_8px_20px_rgba(0,0,0,0.85)]"
                  style={{
                    clipPath:
                      "polygon(18% 0%, 82% 0%, 100% 62%, 50% 100%, 0% 62%)",
                  }}
                >
                  <span
                    className="w-full h-full bg-[#101018] group-hover/arrow:bg-[#E2B788] text-[#E2B788] group-hover/arrow:text-[#08080B] flex items-center justify-center pb-0.5 transition-colors"
                    style={{
                      clipPath:
                        "polygon(18% 0%, 82% 0%, 100% 62%, 50% 100%, 0% 62%)",
                    }}
                  >
                    <ChevronDown className="w-3.5 h-3.5 stroke-[2.75]" />
                  </span>
                </button>
              </div>

              {/* Rotating Vector Curved 35mm Cinema Film Reel (anchored right edge, zero extra circle clutter) */}
              <div
                style={{
                  transform: `translateY(-50%) rotate(${stepPosition * STEP_DEG}deg)`,
                }}
                className="hidden lg:block absolute top-1/2 lg:right-[-280px] xl:right-[-260px] w-[760px] h-[760px] transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform z-10"
              >
                <svg viewBox="0 0 760 760" className="w-full h-full">
                  <defs>
                    <clipPath id="curved-reel-sector">
                      <path d={SECTOR_PATH} />
                    </clipPath>
                    <mask id="reel-ring-mask">
                      <rect width="760" height="760" fill="black" />
                      <circle cx="380" cy="380" r="368" fill="white" />
                      <circle cx="380" cy="380" r="144" fill="black" />
                    </mask>
                  </defs>

                  {/* Continuous Glossy Black Annular Cinema Film Ring */}
                  <rect
                    width="760"
                    height="760"
                    fill="#0B0B11"
                    mask="url(#reel-ring-mask)"
                  />
                  <circle
                    cx="380"
                    cy="380"
                    r="368"
                    fill="none"
                    stroke="rgba(226, 183, 136,0.35)"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx="380"
                    cy="380"
                    r="144"
                    fill="none"
                    stroke="rgba(226, 183, 136,0.3)"
                    strokeWidth="1.2"
                  />

                  {/* Outer 35mm Perforated Sprocket Track Ring */}
                  {Array.from({ length: 72 }).map((_, idx) => (
                    <rect
                      key={`outer-${idx}`}
                      x={380 - 359}
                      y={380 - 5.5}
                      width="11"
                      height="11"
                      rx="2"
                      fill="#181822"
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="0.8"
                      transform={`rotate(${idx * 5} 380 380)`}
                    />
                  ))}

                  {/* Inner 35mm Perforated Sprocket Track Ring */}
                  {Array.from({ length: 48 }).map((_, idx) => (
                    <rect
                      key={`inner-${idx}`}
                      x={380 - 160}
                      y={380 - 4}
                      width="8"
                      height="8"
                      rx="1.5"
                      fill="#181822"
                      stroke="rgba(226, 183, 136,0.25)"
                      strokeWidth="0.7"
                      transform={`rotate(${idx * 7.5} 380 380)`}
                    />
                  ))}

                  {/* 8 Curved Annular Movie Windows Embedded in the Film Reel */}
                  {Array.from({ length: WHEEL_SLOTS }).map((_, physSlot) => {
                    const wrapCycle = Math.round(
                      (stepPosition - physSlot) / WHEEL_SLOTS
                    );
                    const virtualIdx = physSlot + wrapCycle * WHEEL_SLOTS;
                    const itemIdx =
                      ((virtualIdx % totalItems) + totalItems) % totalItems;
                    const slotItem = items[itemIdx];
                    if (!slotItem) return null;

                    const relStep = virtualIdx - stepPosition;
                    const isFocused = relStep === 0;

                    return (
                      <g
                        key={physSlot}
                        transform={`rotate(${-physSlot * STEP_DEG} 380 380)`}
                        onClick={() => {
                          if (isFocused) router.push(getDetailHref(slotItem));
                          else {
                            setStepPosition(virtualIdx);
                            setManualTick((t) => t + 1);
                          }
                        }}
                        className="cursor-pointer group/slice"
                      >
                        <g clipPath="url(#curved-reel-sector)">
                          <rect
                            x="40"
                            y="255"
                            width="185"
                            height="250"
                            fill="#14141E"
                          />
                          <SvgReelSlotImage
                            key={slotItem.id}
                            title={slotItem.title}
                            poster={slotItem.poster}
                            backdrop={slotItem.backdrop}
                            isFocused={isFocused}
                          />
                          <rect
                            x="40"
                            y="255"
                            width="185"
                            height="250"
                            fill={
                              isFocused
                                ? "rgba(8,8,12,0.1)"
                                : "rgba(8,8,12,0.42)"
                            }
                          />
                        </g>

                        {/* Curved Sector Border Frame */}
                        <path
                          d={SECTOR_PATH}
                          fill="none"
                          stroke={
                            isFocused ? "#E2B788" : "rgba(255,255,255,0.18)"
                          }
                          strokeWidth={isFocused ? 3 : 1.5}
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Upright Rotating 3D WebGL Earth Hub Centered Inside the Reel Hollow */}
              <div
                aria-hidden="true"
                className="hidden lg:flex pointer-events-none absolute top-1/2 -translate-y-1/2 lg:right-[-280px] xl:right-[-260px] w-[760px] h-[760px] items-center justify-center z-20"
              >
                <div className="relative w-[275px] h-[275px] flex items-center justify-center">
                  <Earth
                    phiOffset={stepPosition * 0.42}
                    className="w-[275px]"
                  />
                </div>
              </div>

              {/* Mobile Compact Previous/Next Controls */}
              <div className="flex lg:hidden items-center justify-center gap-3 pb-6 w-full absolute bottom-0 inset-x-0 z-30">
                <button
                  type="button"
                  onClick={() => stepWheel(-1)}
                  aria-label="Previous release"
                  className="px-4 py-1.5 rounded-full bg-black/75 border border-white/20 text-xs font-mono text-zinc-200 flex items-center gap-1 cursor-pointer"
                >
                  <ChevronUp className="w-3.5 h-3.5 -rotate-90" /> Prev
                </button>
                <button
                  type="button"
                  onClick={() => stepWheel(1)}
                  aria-label="Next release"
                  className="px-4 py-1.5 rounded-full bg-black/75 border border-white/20 text-xs font-mono text-zinc-200 flex items-center gap-1 cursor-pointer"
                >
                  Next <ChevronDown className="w-3.5 h-3.5 -rotate-90" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
