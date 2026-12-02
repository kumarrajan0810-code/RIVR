"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Trophy,
  Flame,
  Calendar,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Play,
  Film,
  Tv,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MediaType, type MediaItem } from "@/providers/core/types";

type Category = "movies" | "anime" | "dramas";
type TimeWindow = "daily" | "weekly" | "monthly" | "all-time";

interface Top25ShowcaseProps {
  className?: string;
}

function getDetailHref(item: MediaItem): string {
  if (item.type === MediaType.MOVIE) return `/movies/${item.id}`;
  if (item.type === MediaType.ANIME) return `/anime/${item.id}`;
  return `/tv/${item.id}`;
}

/**
 * Diagonal Podium Showcase Card (#01, #02, #03) — NetEase diagonal band inspired
 */
function PodiumSlashCard({ item, rank }: { item: MediaItem; rank: 1 | 2 | 3 }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const rawSrc = item.backdrop || item.poster || "/placeholder-backdrop.svg";
  const imgSrc = rawSrc === failedSrc ? "/placeholder-poster.svg" : rawSrc;
  const detailHref = getDetailHref(item);
  const isReverse = rank === 2;

  const tierStyles =
    rank === 1
      ? {
          accentText: "text-[#E2B788]",
          rimBg: "from-[#E2B788]/70 via-[#E2B788]/25 to-[#E2B788]/55",
          glow: "shadow-[0_18px_45px_rgba(0,0,0,0.75),0_0_28px_rgba(226, 183, 136,0.16)]",
          tint: "rgba(226, 183, 136,0.12)",
        }
      : rank === 2
        ? {
            accentText: "text-[#E4E4E7]",
            rimBg: "from-white/45 via-white/15 to-white/35",
            glow: "shadow-[0_14px_38px_rgba(0,0,0,0.7)]",
            tint: "rgba(244,244,245,0.07)",
          }
        : {
            accentText: "text-[#D4A472]",
            rimBg: "from-[#D4A472]/55 via-[#D4A472]/18 to-[#D4A472]/40",
            glow: "shadow-[0_14px_38px_rgba(0,0,0,0.7)]",
            tint: "rgba(212, 155, 106,0.09)",
          };

  const clipPoly = isReverse
    ? "polygon(0 0, calc(100% - 22px) 0, 100% 100%, 22px 100%)"
    : "polygon(22px 0, 100% 0, calc(100% - 22px) 100%, 0 100%)";

  return (
    <div
      className={cn(
        "group relative p-[1.5px] bg-gradient-to-r transition-all duration-300 hover:-translate-y-0.5",
        tierStyles.rimBg,
        tierStyles.glow
      )}
      style={{ clipPath: clipPoly }}
    >
      {/* Full-card detail navigation overlay */}
      <Link
        href={detailHref}
        aria-label={item.title}
        className="absolute inset-0 z-10"
      />

      <div
        className={cn(
          "relative min-h-[126px] sm:min-h-[144px] bg-[#0B0B11] overflow-hidden flex items-center justify-between gap-4 px-7 sm:px-12 py-4",
          isReverse && "flex-row-reverse"
        )}
        style={{ clipPath: clipPoly }}
      >
        {/* Background Atmospheric Key Artwork sweeping half the diagonal band */}
        <div
          className={cn(
            "absolute inset-y-0 w-[68%] sm:w-[56%] pointer-events-none overflow-hidden",
            isReverse ? "left-0" : "right-0"
          )}
        >
          <Image
            src={imgSrc}
            alt={item.title}
            fill
            onError={() => setFailedSrc(rawSrc)}
            className="object-cover object-center brightness-90 group-hover:scale-105 transition-transform duration-700"
            sizes="(max-width: 768px) 80vw, 55vw"
          />
          <div
            className="absolute inset-0"
            style={{
              background: isReverse
                ? `linear-gradient(to left, #0B0B11 0%, rgba(11,11,17,0.88) 42%, ${tierStyles.tint} 100%)`
                : `linear-gradient(to right, #0B0B11 0%, rgba(11,11,17,0.88) 42%, ${tierStyles.tint} 100%)`,
            }}
          />
        </div>

        {/* Left/Right Info Block */}
        <div
          className={cn(
            "relative z-10 flex items-center gap-4 sm:gap-7 max-w-2xl pointer-events-none",
            isReverse && "flex-row-reverse text-right"
          )}
        >
          {/* Oversized Numeric Podium Stamp */}
          <div
            className={cn(
              "font-editorial font-black italic text-4xl sm:text-6xl leading-none tracking-tighter select-none shrink-0 drop-shadow-[0_6px_18px_rgba(0,0,0,0.8)]",
              tierStyles.accentText
            )}
          >
            {`0${rank}`}
          </div>

          <div className="min-w-0 space-y-1">
            <div
              className={cn(
                "flex items-center flex-wrap gap-2 text-[11px] font-mono text-zinc-300",
                isReverse && "justify-end"
              )}
            >
              {item.rating && item.rating > 0 && (
                <span className="inline-flex items-center gap-1 font-bold text-[#E2B788]">
                  <Star className="w-3 h-3 fill-[#E2B788]" />
                  {item.rating.toFixed(1)}
                </span>
              )}
              {item.year && <span>{item.year}</span>}
              {item.genres[0] && (
                <span className="text-zinc-400">· {item.genres[0].name}</span>
              )}
            </div>

            <h3 className="font-editorial font-black uppercase text-xl sm:text-3xl text-[#F4F4F5] group-hover:text-[#E2B788] transition-colors truncate -skew-x-6">
              {item.title}
            </h3>

            {item.overview && (
              <p className="hidden sm:block text-xs text-zinc-400 line-clamp-1 max-w-xl">
                {item.overview}
              </p>
            )}
          </div>
        </div>

        {/* Direct White Watch CTA sitting above link overlay */}
        <div className="relative z-20 shrink-0">
          <Link
            href={`/watch/${item.id}`}
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-[#F4F4F5] hover:bg-white text-[#08080B] font-bold text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(244,244,245,0.2)] transition-transform hover:scale-105"
          >
            <Play className="w-3.5 h-3.5 fill-[#08080B]" />
            <span className="hidden sm:inline">Watch</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

const TICKET_BARCODE_WIDTHS = [
  "w-[2px]",
  "w-[1px]",
  "w-[3px]",
  "w-[1px]",
  "w-[2px]",
  "w-[1px]",
  "w-[3px]",
  "w-[1.5px]",
  "w-[1px]",
  "w-[2.5px]",
  "w-[1px]",
  "w-[2px]",
  "w-[3px]",
  "w-[1px]",
  "w-[1.5px]",
  "w-[2px]",
  "w-[1px]",
  "w-[3px]",
  "w-[1px]",
  "w-[2px]",
  "w-[1px]",
  "w-[2.5px]",
  "w-[1px]",
  "w-[3px]",
  "w-[1.5px]",
  "w-[1px]",
  "w-[2px]",
];

function TicketSerratedEdge({ position }: { position: "top" | "bottom" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 8"
      preserveAspectRatio="none"
      className={cn(
        "pointer-events-none absolute inset-x-0 z-30 h-2 w-full",
        position === "top" ? "top-0" : "bottom-0 rotate-180"
      )}
    >
      <path
        d="M0,0 L240,0 L240,2 Q234,8 228,2 Q222,8 216,2 Q210,8 204,2 Q198,8 192,2 Q186,8 180,2 Q174,8 168,2 Q162,8 156,2 Q150,8 144,2 Q138,8 132,2 Q126,8 120,2 Q114,8 108,2 Q102,8 96,2 Q90,8 84,2 Q78,8 72,2 Q66,8 60,2 Q54,8 48,2 Q42,8 36,2 Q30,8 24,2 Q18,8 12,2 Q6,8 0,2 Z"
        fill="#08080B"
      />
    </svg>
  );
}

/**
 * Layered Gaming Ticket Card (#04 - #09) — Unified Obsidian & Champagne Gold
 */
function ArcaneSpineRankCard({ item, rank }: { item: MediaItem; rank: number }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const rawSrc = item.poster || item.backdrop || "/placeholder-poster.svg";
  const imgSrc = rawSrc === failedSrc ? "/placeholder-poster.svg" : rawSrc;
  const href = getDetailHref(item);
  const rankStr = rank.toString().padStart(2, "0");

  const typeShort =
    item.type === MediaType.MOVIE
      ? "MOVIE"
      : item.type === MediaType.ANIME
        ? "ANIME"
        : "SERIES";

  return (
    <Link
      href={href}
      className="group relative block pt-1.5 pb-1 select-none"
    >
      {/* Back Tilted Shadow Ticket Layer (Image 1 & 2 layered stub depth) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1.5 top-1 bottom-1.5 bg-[#151520] border border-[#E2B788]/20 -rotate-2 group-hover:-rotate-3 group-hover:border-[#E2B788]/45 transition-all duration-300"
      />

      {/* Main Front Ticket Card */}
      <div className="relative flex flex-col bg-[#0F0F17] border-x border-[#E2B788]/40 group-hover:border-[#E2B788] shadow-[0_18px_40px_rgba(0,0,0,0.78)] group-hover:shadow-[0_24px_54px_rgba(0,0,0,0.94),0_0_28px_rgba(226, 183, 136,0.22)] transition-all duration-300 group-hover:-translate-y-2 overflow-hidden">
        {/* Serrated Top & Bottom Ticket Edges */}
        <TicketSerratedEdge position="top" />
        <TicketSerratedEdge position="bottom" />

        {/* Subtle Metallic Foil Sweep on Hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent skew-x-12"
        />

        {/* Top Ticket Stub Header: Clean 04-09 Top-Left Only + Rating Top-Right */}
        <div className="relative z-10 px-3 pt-3.5 pb-2 flex items-center justify-between bg-[#14141F] border-b border-white/[0.07]">
          <span className="inline-flex items-center px-2 py-0.5 bg-[#E2B788] text-[#08080B] font-editorial font-black italic text-xs leading-none -skew-x-12 shadow-sm">
            {rankStr}
          </span>

          {item.rating && item.rating > 0 ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#F4F4F5]">
              <Star className="w-3 h-3 fill-[#E2B788] text-[#E2B788]" />
              {item.rating.toFixed(1)}
            </span>
          ) : (
            <span className="text-[10px] font-mono font-semibold text-zinc-400">
              {item.year || "HD"}
            </span>
          )}
        </div>

        {/* Full-Bleed Artwork Canvas with Diagonal Gaming Slash */}
        <div className="relative aspect-[2/2.35] overflow-hidden bg-[#09090D]">
          <Image
            src={imgSrc}
            alt={item.title}
            fill
            onError={() => setFailedSrc(rawSrc)}
            className="object-cover object-top brightness-95 group-hover:scale-105 transition-transform duration-500"
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 18vw"
          />

          {/* Dramatic Gaming Gradient & Diagonal Accent Slash */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F0F17] via-[#0F0F17]/20 to-transparent pointer-events-none" />
          <div
            aria-hidden="true"
            className="absolute -bottom-3 inset-x-0 h-6 bg-[#0F0F17] -skew-y-3 border-t border-[#E2B788]/55"
          />

          {/* Hover Play Pill */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
            <div className="w-10 h-10 rounded-full bg-[#F4F4F5] text-[#08080B] flex items-center justify-center shadow-[0_0_24px_rgba(244,244,245,0.4)] transform scale-75 group-hover:scale-100 transition-transform">
              <Play className="w-4 h-4 fill-[#08080B] ml-0.5" />
            </div>
          </div>
        </div>

        {/* Perforated Tear Divider with Deep Side Punch Notches */}
        <div className="relative flex items-center my-0.5 z-10">
          <span
            aria-hidden="true"
            className="w-3 h-4 -ml-[1px] rounded-r-full bg-[#08080B] border-y border-r border-[#E2B788]/45 group-hover:border-[#E2B788] transition-colors shrink-0"
          />
          <div className="flex-1 border-t border-dashed border-[#E2B788]/35 mx-1.5" />
          <span
            aria-hidden="true"
            className="w-3 h-4 -mr-[1px] rounded-l-full bg-[#08080B] border-y border-l border-[#E2B788]/45 group-hover:border-[#E2B788] transition-colors shrink-0"
          />
        </div>

        {/* Gaming Ticket Lower Stub: Skewed Display Title + Mini Spec Ledger + Watermark Seal */}
        <div className="relative px-3 pt-1.5 pb-2 space-y-2 overflow-hidden z-10">
          {/* Subtle Stamp Emblem Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-2.5 bottom-0 w-11 h-11 rounded-full border border-dashed border-[#E2B788]/20 flex items-center justify-center"
          >
            <span className="w-5 h-5 rotate-45 border border-[#E2B788]/15" />
          </div>

          <h3 className="font-editorial font-black italic uppercase tracking-tight text-sm sm:text-[15px] leading-tight text-[#F4F4F5] group-hover:text-[#E2B788] transition-colors line-clamp-1 -skew-x-6 origin-left">
            {item.title}
          </h3>

          <div className="grid grid-cols-3 gap-1 pt-1.5 border-t border-white/[0.08] text-[10px]">
            <div className="min-w-0">
              <span className="block text-[8px] font-mono uppercase text-zinc-500">
                Year
              </span>
              <span className="font-bold text-zinc-200 truncate block">
                {item.year || "TBA"}
              </span>
            </div>
            <div className="min-w-0">
              <span className="block text-[8px] font-mono uppercase text-zinc-500">
                Genre
              </span>
              <span className="font-bold text-zinc-200 truncate block">
                {item.genres[0]?.name || typeShort}
              </span>
            </div>
            <div className="min-w-0 text-right">
              <span className="block text-[8px] font-mono uppercase text-zinc-500">
                Tier
              </span>
              <span className="font-bold text-[#E2B788] truncate block">
                {typeShort}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Barcode Footer above Bottom Serrated Teeth */}
        <div className="px-3 pt-1 pb-4 relative z-10">
          <div
            aria-hidden="true"
            className="flex items-stretch justify-between gap-[1.5px] h-3.5 opacity-75 group-hover:opacity-100 transition-opacity"
          >
            {TICKET_BARCODE_WIDTHS.map((widthClass, barIdx) => (
              <span
                key={barIdx}
                className={cn("h-full bg-[#E2B788]/80 rounded-[0.5px]", widthClass)}
              />
            ))}
          </div>
        </div>
      </div>
    </Link>
  );
}

/**
 * Chamfered Vertical Pillar Card (#10 - #25)
 */
function Top25Card({ item, rank }: { item: MediaItem; rank: number }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const rawSrc = item.poster || "/placeholder-poster.svg";
  const imgSrc = rawSrc === failedSrc ? "/placeholder-poster.svg" : rawSrc;
  const href = getDetailHref(item);

  return (
    <Link
      href={href}
      className="group relative flex-shrink-0 w-[155px] sm:w-[175px] md:w-[190px] block pt-1.5 pb-1 select-none"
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
          {imgSrc ? (
            <Image
              src={imgSrc}
              alt={item.title}
              fill
              onError={() => setFailedSrc(rawSrc)}
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              sizes="(max-width: 768px) 160px, 190px"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted">
              <Play className="w-8 h-8" />
            </div>
          )}

          <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#08080B]/88 border border-[#E2B788]/40 font-mono font-bold text-xs text-[#E2B788] z-10 backdrop-blur-md">
            #{rank.toString().padStart(2, "0")}
          </div>

          {item.rating && (
            <div className="absolute top-2.5 right-3 bg-[#08080B]/85 px-2 py-0.5 rounded text-[11px] font-mono font-semibold text-[#F4F4F5] border border-white/15 backdrop-blur-md z-10">
              ★ {item.rating.toFixed(1)}
            </div>
          )}

          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center z-20 pointer-events-none">
            <div className="opacity-0 group-hover:opacity-100 transition-all transform scale-75 group-hover:scale-100">
              <div className="w-11 h-11 rounded-full bg-[#F4F4F5] text-[#08080B] flex items-center justify-center shadow-2xl">
                <Play className="w-4 h-4 text-[#08080B] fill-[#08080B] ml-0.5" />
              </div>
            </div>
          </div>

          {/* Integrated Sleek Dark Nameplate Footer */}
          <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#060609] via-[#060609]/92 to-transparent pt-12 pb-3 px-3">
            <div className="w-6 h-[2px] bg-[#E2B788]/75 group-hover:w-10 group-hover:bg-[#E2B788] transition-all duration-300 mb-1.5" />
            <h3 className="font-editorial font-bold uppercase tracking-wide text-[13px] sm:text-sm text-[#F4F4F5] line-clamp-1 group-hover:text-[#E2B788] transition-colors">
              {item.title}
            </h3>
            <p className="text-[10px] font-mono text-zinc-400 mt-0.5">
              {item.year || ""} {item.genres[0] ? `· ${item.genres[0].name}` : ""}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function Top25Showcase({ className }: Top25ShowcaseProps) {
  const [category, setCategory] = useState<Category>("movies");
  const [window, setWindow] = useState<TimeWindow>("weekly");
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);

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
    el.scrollBy({ left: direction === "left" ? -amount : amount, behavior: "smooth" });
    setTimeout(checkScroll, 400);
  };

  useEffect(() => {
    async function fetchLeaderboard() {
      setLoading(true);
      try {
        const res = await fetch(`/api/media/top25?category=${category}&window=${window}`);
        if (res.ok) {
          const data = await res.json();
          if (data.items?.length > 0) setItems(data.items);
        }
      } catch (err) {
        console.error("Error fetching Top 25:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchLeaderboard();
  }, [category, window]);

  const windowOptions: { id: TimeWindow; label: string; icon: React.ReactNode }[] = [
    { id: "daily", label: "Daily", icon: <Flame className="w-3.5 h-3.5" /> },
    { id: "weekly", label: "Weekly", icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: "monthly", label: "Monthly", icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: "all-time", label: "All-Time", icon: <Trophy className="w-3.5 h-3.5" /> },
  ];

  const podiumItems = items.slice(0, 3);
  const gridItems = items.slice(3, 9);
  const remainingItems = items.slice(9);

  return (
    <section className={cn("relative group/carousel space-y-6", className)}>
      {/* Header + Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <h2 className="font-editorial text-2xl md:text-3xl font-black text-[#F4F4F5]">
            Leaderboard
          </h2>
          <span className="px-2.5 py-0.5 rounded-full bg-[#E2B788]/15 border border-[#E2B788]/35 text-[11px] font-mono font-bold text-[#E2B788]">
            Top 25
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5">
          {/* Category Tabs */}
          <div className="flex items-center gap-1 bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.1] px-2 py-1 shadow-xl shadow-black/40 chamfer-dock">
            {(
              [
                { id: "movies", label: "Movies", icon: Film },
                { id: "anime", label: "Anime", icon: Sparkles },
                { id: "dramas", label: "Dramas", icon: Tv },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer",
                    active
                      ? "bg-[#2C2C32] text-white shadow-sm"
                      : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Time Window Selector */}
          <div className="flex items-center gap-1 bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.1] px-2 py-1 shadow-xl shadow-black/40 chamfer-dock overflow-x-auto no-scrollbar">
            {windowOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setWindow(opt.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer",
                  window === opt.id
                    ? "bg-[#2C2C32] text-white shadow-sm"
                    : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
                )}
              >
                {opt.icon}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-32 sm:h-36 rounded-xl bg-[#111116] animate-pulse" />
          ))}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="aspect-[2/3.5] rounded-md bg-[#111116] animate-pulse" />
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Tier 1: Diagonal Alternating Podium Slashes (#01, #02, #03) */}
          <div className="space-y-3">
            {podiumItems.map((item, idx) => (
              <PodiumSlashCard
                key={item.id}
                item={item}
                rank={(idx + 1) as 1 | 2 | 3}
              />
            ))}
          </div>

          {/* Tier 2: Cinema Ticket Cards (#04 - #09) */}
          {gridItems.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
              {gridItems.map((item, idx) => (
                <ArcaneSpineRankCard key={item.id} item={item} rank={idx + 4} />
              ))}
            </div>
          )}

          {/* Tier 3: Ranks #10 - #25 Horizontal Chamfered Rail */}
          {remainingItems.length > 0 && (
            <div className="relative pt-1 -mx-1">
              {canScrollLeft && (
                <button
                  onClick={() => scroll("left")}
                  className="hidden sm:flex absolute left-2 top-1/2 -translate-y-8 z-20 w-9 h-9 rounded-lg items-center justify-center bg-[#08080B]/85 hover:bg-[#E2B788] text-white hover:text-[#08080B] border border-white/15 backdrop-blur-md opacity-0 group-hover/carousel:opacity-100 transition-all cursor-pointer"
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
                {remainingItems.map((item, idx) => (
                  <Top25Card key={item.id} item={item} rank={idx + 10} />
                ))}
              </div>

              {canScrollRight && (
                <button
                  onClick={() => scroll("right")}
                  className="hidden sm:flex absolute right-2 top-1/2 -translate-y-8 z-20 w-9 h-9 rounded-lg items-center justify-center bg-[#08080B]/85 hover:bg-[#E2B788] text-white hover:text-[#08080B] border border-white/15 backdrop-blur-md opacity-0 group-hover/carousel:opacity-100 transition-all cursor-pointer"
                  aria-label="Scroll right"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
