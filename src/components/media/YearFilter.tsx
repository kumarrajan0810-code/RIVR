"use client";

import { Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

interface YearFilterProps {
  selectedYear: number | null;
  onSelectYear: (year: number | null) => void;
  className?: string;
}

const POPULAR_YEARS = [2026, 2025, 2024, 2023, 2022, 2021, 2020];
const EXTENDED_YEARS: number[] = [];
for (let y = 2019; y >= 1980; y--) {
  EXTENDED_YEARS.push(y);
}

export function YearFilter({ selectedYear, onSelectYear, className }: YearFilterProps) {
  const isCustomYear = selectedYear !== null && !POPULAR_YEARS.includes(selectedYear);

  return (
    <div className={cn("flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1", className)}>
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-muted-foreground mr-1.5 flex-shrink-0 font-mono">
        <Calendar className="w-3.5 h-3.5 text-[#E2B788]" />
        <span>Year</span>
      </div>

      <button
        type="button"
        onClick={() => onSelectYear(null)}
        className={cn(
          "px-3 py-1 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer border",
          selectedYear === null
            ? "bg-[#2C2C32] text-white border-white/15 font-semibold shadow-sm"
            : "bg-[#121215]/95 text-[#A1A1AA] border-white/[0.08] hover:text-white hover:bg-white/[0.05]"
        )}
      >
        All
      </button>

      {POPULAR_YEARS.map((year) => {
        const isSelected = selectedYear === year;
        return (
          <button
            key={year}
            type="button"
            onClick={() => onSelectYear(isSelected ? null : year)}
            className={cn(
              "px-3 py-1 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer border font-mono",
              isSelected
                ? "bg-[#2C2C32] text-white border-white/15 font-semibold shadow-sm"
                : "bg-[#121215]/95 text-[#A1A1AA] border-white/[0.08] hover:text-white hover:bg-white/[0.05]"
            )}
          >
            {year}
          </button>
        );
      })}

      {/* Dropdown for older years */}
      <div className="relative flex-shrink-0">
        <select
          value={isCustomYear ? selectedYear : ""}
          onChange={(e) => {
            const val = e.target.value;
            onSelectYear(val ? parseInt(val, 10) : null);
          }}
          className={cn(
            "px-2.5 py-1 rounded-md text-xs font-semibold bg-[#111116] border border-white/10 hover:border-white/20 transition-all cursor-pointer appearance-none pr-6 font-mono",
            isCustomYear ? "bg-[#E2B788] text-[#08080B] font-bold border-[#E2B788]" : "text-muted-foreground hover:text-white"
          )}
        >
          <option value="" className="bg-[#181818] text-white">
            {isCustomYear ? `${selectedYear}` : "Older..."}
          </option>
          {EXTENDED_YEARS.map((y) => (
            <option key={y} value={y} className="bg-[#181818] text-white">
              {y}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">
          ▼
        </span>
      </div>
    </div>
  );
}

