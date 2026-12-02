import { Film, Tv, Sparkles } from "lucide-react";
import { MediaType } from "@/providers/core/types";

interface MediaPosterFallbackProps {
  title: string;
  type?: MediaType;
  year?: number;
  genre?: string;
}

const ACCENT_PALETTES = [
  "from-[#E2B788]/18 via-[#111118] to-[#060609]",
  "from-[#C99562]/18 via-[#121017] to-[#060609]",
  "from-[#D4B48F]/16 via-[#10121A] to-[#060609]",
  "from-[#B8926A]/18 via-[#131116] to-[#060609]",
];

function getTitleMonogram(title: string): string {
  const words = title
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !["the", "a", "an", "of"].includes(w.toLowerCase()));
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return title.slice(0, 2).toUpperCase() || "HD";
}

function hashTitle(title: string): number {
  let h = 0;
  for (let i = 0; i < title.length; i++) {
    h = (h * 31 + title.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** Editorial noir fallback artwork when a title lacks a poster or image fails to load. */
export function MediaPosterFallback({
  title,
  type,
  year,
  genre,
}: MediaPosterFallbackProps) {
  const monogram = getTitleMonogram(title);
  const gradientClass =
    ACCENT_PALETTES[hashTitle(title) % ACCENT_PALETTES.length];
  const TypeIcon =
    type === MediaType.ANIME ? Sparkles : type === MediaType.SERIES ? Tv : Film;

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br ${gradientClass} flex flex-col items-center justify-center p-4 pb-16 select-none`}
    >
      {/* Ambient Obsidian Spotlight & Diagonal Key Shaft */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full bg-[#E2B788]/[0.09] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/3 w-16 -skew-x-12 bg-gradient-to-b from-transparent via-[#E2B788]/[0.04] to-transparent"
      />

      {/* Fine Cinema Viewfinder Corner Brackets */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t border-l border-[#E2B788]/30"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-14 right-3 w-3.5 h-3.5 border-b border-r border-[#E2B788]/30"
      />

      {/* Ghost Architectural Monogram */}
      <span
        aria-hidden="true"
        className="pointer-events-none font-editorial font-black text-[78px] leading-none tracking-tighter text-white/[0.04] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[62%]"
      >
        {monogram}
      </span>

      {/* Concentric Reticle Emblem & Title Typography */}
      <div className="relative z-10 flex flex-col items-center text-center gap-2.5 max-w-full">
        <div className="w-10 h-10 rounded-full border border-[#E2B788]/30 bg-[#0D0D14]/80 flex items-center justify-center shadow-[0_0_24px_rgba(226,183,136,0.12)]">
          <div className="w-7 h-7 rounded-full border border-white/10 flex items-center justify-center text-[#E2B788]">
            <TypeIcon className="w-3.5 h-3.5" />
          </div>
        </div>

        <p className="font-editorial font-bold uppercase tracking-wider text-sm sm:text-base text-[#F4F4F5]/95 leading-snug line-clamp-3 px-1 drop-shadow">
          {title}
        </p>

        {(genre || year) && (
          <div className="flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-[0.2em] text-[#E2B788]/75">
            {genre && <span className="truncate max-w-[90px]">{genre}</span>}
            {genre && year && <span className="text-white/25">·</span>}
            {year && <span>{year}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
