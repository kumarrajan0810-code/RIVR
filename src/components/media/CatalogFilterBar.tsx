"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export type CatalogSortOption = "popularity" | "rating" | "newest" | "title";

export interface FilterCountryOption {
  code: string;
  name: string;
}

export const CATALOG_COUNTRY_OPTIONS: FilterCountryOption[] = [
  { code: "AU", name: "Australia" },
  { code: "BR", name: "Brazil" },
  { code: "CA", name: "Canada" },
  { code: "CN", name: "China" },
  { code: "FR", name: "France" },
  { code: "DE", name: "Germany" },
  { code: "IN", name: "India" },
  { code: "IT", name: "Italy" },
  { code: "JP", name: "Japan" },
  { code: "MX", name: "Mexico" },
  { code: "KR", name: "South Korea" },
  { code: "ES", name: "Spain" },
  { code: "TH", name: "Thailand" },
  { code: "TR", name: "Türkiye" },
  { code: "GB", name: "United Kingdom" },
  { code: "US", name: "United States" },
];

export const CATALOG_YEAR_OPTIONS: number[] = [
  2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2010,
  2005, 2000, 1995,
];

const SORT_OPTIONS: { id: CatalogSortOption; label: string }[] = [
  { id: "popularity", label: "Most popular" },
  { id: "rating", label: "Highest rated" },
  { id: "newest", label: "Newest first" },
  { id: "title", label: "Title A–Z" },
];

interface CatalogFilterBarProps {
  title?: string;
  genres: string[];
  selectedGenres: string[];
  onToggleGenre: (genre: string) => void;
  onClearGenres: () => void;
  selectedYears: number[];
  onToggleYear: (year: number) => void;
  onClearYears: () => void;
  selectedCountries: string[];
  onToggleCountry: (countryCode: string) => void;
  onClearCountries: () => void;
  sort: CatalogSortOption;
  onSortChange: (sort: CatalogSortOption) => void;
  onResetAll: () => void;
  showCountries?: boolean;
}

type OpenDropdown = "genres" | "years" | "countries" | "sort" | null;

export function CatalogFilterBar({
  title,
  genres,
  selectedGenres,
  onToggleGenre,
  onClearGenres,
  selectedYears,
  onToggleYear,
  onClearYears,
  selectedCountries,
  onToggleCountry,
  onClearCountries,
  sort,
  onSortChange,
  onResetAll,
  showCountries = true,
}: CatalogFilterBarProps) {
  const [openMenu, setOpenMenu] = useState<OpenDropdown>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  const activeSortLabel =
    SORT_OPTIONS.find((opt) => opt.id === sort)?.label || "Most popular";

  const hasAnyFilter =
    selectedGenres.length > 0 ||
    selectedYears.length > 0 ||
    selectedCountries.length > 0;

  return (
    <div ref={rootRef} className={title ? "space-y-4" : undefined}>
      {title && (
        <h1 className="font-editorial text-2xl sm:text-3xl font-black text-[#F4F4F5]">
          {title}
        </h1>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left Filter Pills */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Genres Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu((prev) => (prev === "genres" ? null : "genres"))
              }
              aria-expanded={openMenu === "genres"}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium border transition-all cursor-pointer",
                openMenu === "genres" || selectedGenres.length > 0
                  ? "bg-[#1B1B22] border-white/80 text-white"
                  : "bg-[#141418] border-white/[0.1] text-zinc-300 hover:text-white hover:border-white/25"
              )}
            >
              <span>
                {selectedGenres.length === 1
                  ? selectedGenres[0]
                  : selectedGenres.length > 1
                    ? `Genres (${selectedGenres.length})`
                    : "Genres"}
              </span>
              <ChevronDown
                className={cn(
                  "w-3.5 h-3.5 transition-transform duration-200",
                  openMenu === "genres" && "rotate-180"
                )}
              />
            </button>

            {openMenu === "genres" && (
              <div className="absolute left-0 top-full mt-2 z-50 w-[300px] sm:w-[340px] rounded-xl bg-[#16161B]/98 backdrop-blur-2xl border border-white/[0.12] shadow-[0_24px_60px_rgba(0,0,0,0.9)] p-2.5">
                {selectedGenres.length > 0 && (
                  <div className="flex items-center justify-between px-1 pb-2 mb-1.5 border-b border-white/[0.08]">
                    <span className="text-[11px] text-zinc-400">
                      {selectedGenres.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={onClearGenres}
                      className="text-[11px] font-medium text-[#E2B788] hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1 max-h-72 overflow-y-auto">
                  {genres.map((genre) => {
                    const checked = selectedGenres.includes(genre);
                    return (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => onToggleGenre(genre)}
                        className={cn(
                          "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition-all text-left cursor-pointer border",
                          checked
                            ? "border-white/80 bg-white/[0.06] text-white font-medium"
                            : "border-transparent text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                        )}
                      >
                        <span
                          className={cn(
                            "w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors",
                            checked
                              ? "border-[#E2B788] bg-[#E2B788]/20 text-[#E2B788]"
                              : "border-white/25 bg-transparent"
                          )}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                        </span>
                        <span className="truncate">{genre}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Years Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu((prev) => (prev === "years" ? null : "years"))
              }
              aria-expanded={openMenu === "years"}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium border transition-all cursor-pointer",
                openMenu === "years" || selectedYears.length > 0
                  ? "bg-[#1B1B22] border-white/80 text-white"
                  : "bg-[#141418] border-white/[0.1] text-zinc-300 hover:text-white hover:border-white/25"
              )}
            >
              <span>
                {selectedYears.length === 1
                  ? String(selectedYears[0])
                  : selectedYears.length > 1
                    ? `Years (${selectedYears.length})`
                    : "Years"}
              </span>
              <ChevronDown
                className={cn(
                  "w-3.5 h-3.5 transition-transform duration-200",
                  openMenu === "years" && "rotate-180"
                )}
              />
            </button>

            {openMenu === "years" && (
              <div className="absolute left-0 top-full mt-2 z-50 w-[260px] sm:w-[290px] rounded-xl bg-[#16161B]/98 backdrop-blur-2xl border border-white/[0.12] shadow-[0_24px_60px_rgba(0,0,0,0.9)] p-2.5">
                {selectedYears.length > 0 && (
                  <div className="flex items-center justify-between px-1 pb-2 mb-1.5 border-b border-white/[0.08]">
                    <span className="text-[11px] text-zinc-400">
                      {selectedYears.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={onClearYears}
                      className="text-[11px] font-medium text-[#E2B788] hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1 max-h-72 overflow-y-auto">
                  {CATALOG_YEAR_OPTIONS.map((year) => {
                    const checked = selectedYears.includes(year);
                    return (
                      <button
                        key={year}
                        type="button"
                        onClick={() => onToggleYear(year)}
                        className={cn(
                          "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-mono transition-all text-left cursor-pointer border",
                          checked
                            ? "border-white/80 bg-white/[0.06] text-white font-semibold"
                            : "border-transparent text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                        )}
                      >
                        <span
                          className={cn(
                            "w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors",
                            checked
                              ? "border-[#E2B788] bg-[#E2B788]/20 text-[#E2B788]"
                              : "border-white/25 bg-transparent"
                          )}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                        </span>
                        <span>{year}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Countries Dropdown */}
          {showCountries && (
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenMenu((prev) =>
                    prev === "countries" ? null : "countries"
                  )
                }
                aria-expanded={openMenu === "countries"}
                className={cn(
                  "inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium border transition-all cursor-pointer",
                  openMenu === "countries" || selectedCountries.length > 0
                    ? "bg-[#1B1B22] border-white/80 text-white"
                    : "bg-[#141418] border-white/[0.1] text-zinc-300 hover:text-white hover:border-white/25"
                )}
              >
                <span>
                  {selectedCountries.length === 1
                    ? CATALOG_COUNTRY_OPTIONS.find(
                        (c) => c.code === selectedCountries[0]
                      )?.name || selectedCountries[0]
                    : selectedCountries.length > 1
                      ? `Countries (${selectedCountries.length})`
                      : "Countries"}
                </span>
                <ChevronDown
                  className={cn(
                    "w-3.5 h-3.5 transition-transform duration-200",
                    openMenu === "countries" && "rotate-180"
                  )}
                />
              </button>

              {openMenu === "countries" && (
                <div className="absolute left-0 top-full mt-2 z-50 w-[300px] sm:w-[340px] rounded-xl bg-[#16161B]/98 backdrop-blur-2xl border border-white/[0.12] shadow-[0_24px_60px_rgba(0,0,0,0.9)] p-2.5">
                  {selectedCountries.length > 0 && (
                    <div className="flex items-center justify-between px-1 pb-2 mb-1.5 border-b border-white/[0.08]">
                      <span className="text-[11px] text-zinc-400">
                        {selectedCountries.length} selected
                      </span>
                      <button
                        type="button"
                        onClick={onClearCountries}
                        className="text-[11px] font-medium text-[#E2B788] hover:underline cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-1 max-h-72 overflow-y-auto">
                    {CATALOG_COUNTRY_OPTIONS.map((country) => {
                      const checked = selectedCountries.includes(country.code);
                      return (
                        <button
                          key={country.code}
                          type="button"
                          onClick={() => onToggleCountry(country.code)}
                          className={cn(
                            "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition-all text-left cursor-pointer border",
                            checked
                              ? "border-white/80 bg-white/[0.06] text-white font-medium"
                              : "border-transparent text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                          )}
                        >
                          <span
                            className={cn(
                              "w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors",
                              checked
                                ? "border-[#E2B788] bg-[#E2B788]/20 text-[#E2B788]"
                                : "border-white/25 bg-transparent"
                            )}
                          >
                            {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                          </span>
                          <span className="truncate">{country.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {hasAnyFilter && (
            <button
              type="button"
              onClick={() => {
                onResetAll();
                setOpenMenu(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* Right: Sort By Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenMenu((prev) => (prev === "sort" ? null : "sort"))
            }
            aria-expanded={openMenu === "sort"}
            className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] text-zinc-400 hover:text-white transition-colors cursor-pointer py-1.5"
          >
            <span>Sort by:</span>
            <span className="font-semibold text-white">{activeSortLabel}</span>
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 transition-transform duration-200",
                openMenu === "sort" && "rotate-180"
              )}
            />
          </button>

          {openMenu === "sort" && (
            <div className="absolute right-0 top-full mt-2 z-50 min-w-[180px] rounded-xl bg-[#16161B]/98 backdrop-blur-2xl border border-white/[0.12] shadow-[0_24px_60px_rgba(0,0,0,0.9)] p-1.5 space-y-0.5">
              {SORT_OPTIONS.map((opt) => {
                const isActive = sort === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onSortChange(opt.id);
                      setOpenMenu(null);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs transition-colors text-left cursor-pointer",
                      isActive
                        ? "bg-[#2C2C32] text-white font-semibold"
                        : "text-zinc-300 hover:bg-white/[0.06] hover:text-white"
                    )}
                  >
                    <span>{opt.label}</span>
                    {isActive && <Check className="w-3.5 h-3.5 text-[#E2B788]" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
