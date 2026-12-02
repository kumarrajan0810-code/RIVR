"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Season } from "@/providers/core/types";

interface SeasonSelectorProps {
  seasons: Season[];
  activeSeason: number;
  onSeasonChange: (seasonNumber: number) => void;
  className?: string;
}

export function SeasonSelector({
  seasons,
  activeSeason,
  onSeasonChange,
  className,
}: SeasonSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!seasons || seasons.length === 0) return null;

  const currentSeason =
    seasons.find((s) => s.seasonNumber === activeSeason) || seasons[0];

  return (
    <div ref={containerRef} className={cn("relative inline-block", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 text-lg sm:text-xl font-bold text-white hover:text-zinc-200 transition-colors cursor-pointer"
      >
        <span>{currentSeason?.title || `Season ${activeSeason}`}</span>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-zinc-400 transition-transform duration-200",
            open && "rotate-180 text-white"
          )}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-2 z-40 min-w-[220px] max-h-72 overflow-y-auto rounded-xl bg-[#16161B]/98 backdrop-blur-2xl border border-white/[0.12] shadow-[0_20px_50px_rgba(0,0,0,0.85)] p-1.5 space-y-0.5">
          {seasons.map((season) => {
            const isActive = activeSeason === season.seasonNumber;
            return (
              <button
                key={season.seasonNumber}
                type="button"
                onClick={() => {
                  onSeasonChange(season.seasonNumber);
                  setOpen(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-xs sm:text-sm transition-colors cursor-pointer text-left",
                  isActive
                    ? "bg-[#2C2C32] text-white font-semibold"
                    : "text-zinc-300 hover:bg-white/[0.06] hover:text-white"
                )}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  {isActive && <Check className="w-3.5 h-3.5 text-[#E2B788] shrink-0" />}
                  <span className="truncate">{season.title}</span>
                </span>
                <span className="text-[11px] font-mono text-zinc-400 shrink-0">
                  {season.episodeCount} ep
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
