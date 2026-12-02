"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Home,
  Film,
  Tv,
  Sparkles,
  Star,
  Heart,
  PlayCircle,
  Search,
  Settings,
  X,
  Loader2,
  ArrowUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandWordmark } from "./BrandLogo";
import { useDebounce } from "@/hooks/useDebounce";
import { MediaType, type MediaItem } from "@/providers/core/types";

const NAV_LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/movies", label: "Movies", icon: Film },
  { href: "/tv", label: "Series", icon: Tv },
  { href: "/anime", label: "Anime", icon: Sparkles },
  { href: "/stars", label: "Stars", icon: Star },
  { href: "/my-list", label: "Vault", icon: Heart },
  { href: "/continue-watching", label: "Resume", icon: PlayCircle },
];

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "movie" | "series" | "anime">("all");
  const [results, setResults] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);

  const debouncedQuery = useDebounce(query, 240);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
    setResults([]);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // '/' shortcut to open command search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setQuery("");
        setResults([]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      const t = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(t);
    }
  }, [searchOpen]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
        setQuery("");
        setResults([]);
      }
    };
    if (searchOpen) document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [searchOpen]);

  useEffect(() => {
    if (!debouncedQuery.trim()) return;

    let cancelled = false;
    async function runSearch() {
      setLoading(true);
      try {
        const params = new URLSearchParams({ q: debouncedQuery.trim() });
        if (typeFilter !== "all") params.set("type", typeFilter);
        const res = await fetch(`/api/media/search?${params.toString()}`);
        if (res.ok && !cancelled) {
          const data = await res.json();
          setResults(data.items || []);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    runSearch();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, typeFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    closeSearch();
    if (!trimmed) {
      router.push("/search");
      return;
    }
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        scrolled
          ? "bg-[#08080B]/88 backdrop-blur-2xl border-b border-white/[0.08] shadow-2xl shadow-black/50"
          : "bg-gradient-to-b from-[#08080B]/90 via-[#08080B]/45 to-transparent"
      )}
    >
      <div className="w-full h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4 relative">
        {/* Left: Brand Mark */}
        <Link href="/" className="flex items-center gap-3 group flex-shrink-0">
          <BrandWordmark size="md" height={28} />
        </Link>

        {/* Center: Notched Editorial Nav Dock */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1 bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.1] px-2 py-1 shadow-xl shadow-black/40 relative"
          style={{
            clipPath:
              "polygon(12px 0, calc(100% - 12px) 0, 100% 10px, 100% 100%, calc(100% - 12px) 100%, 12px 100%, 0 calc(100% - 10px), 0 0)",
          }}
        >
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-[0.1em] transition-all whitespace-nowrap",
                  isActive
                    ? "bg-[#2C2C32] text-white shadow-sm"
                    : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
                )}
              >
                <Icon className="w-3.5 h-3.5 text-current" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Command Search + Settings */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className={cn(
              "flex items-center gap-2.5 h-9 px-3 sm:px-3.5 rounded-lg border text-xs font-medium transition-all cursor-pointer backdrop-blur-md",
              searchOpen
                ? "bg-[#E2B788] text-[#08080B] border-[#E2B788] font-bold"
                : "bg-[#111116]/85 border-white/[0.1] text-[#B4B4C2] hover:text-white hover:border-[#E2B788]/40"
            )}
            title="Search titles (/)"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline tracking-wide">Search</span>
            <kbd
              className={cn(
                "hidden md:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded border",
                searchOpen
                  ? "border-black/25 bg-black/10 text-black"
                  : "border-white/10 bg-white/5 text-muted-foreground"
              )}
            >
              /
            </kbd>
          </button>

          <Link
            href="/settings"
            className={cn(
              "h-9 w-9 rounded-lg border flex items-center justify-center transition-all backdrop-blur-md",
              pathname.startsWith("/settings")
                ? "bg-[#E2B788]/15 border-[#E2B788]/50 text-[#E2B788]"
                : "bg-[#111116]/85 border-white/[0.1] text-[#B4B4C2] hover:text-white hover:border-white/25"
            )}
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </Link>
        </div>

        {/* Floating Instant Search Overlay */}
        {searchOpen && (
          <div
            ref={searchRef}
            className="absolute top-[68px] right-4 sm:right-6 lg:right-10 w-[calc(100vw-32px)] sm:w-[460px] bg-[#101015]/96 backdrop-blur-2xl border border-white/[0.12] rounded-xl shadow-2xl shadow-black/80 overflow-hidden z-50"
          >
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-2.5 px-4 py-3 border-b border-white/[0.08]"
            >
              <Search className="w-4 h-4 text-[#E2B788] flex-shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuery(val);
                  if (!val.trim()) {
                    setResults([]);
                    setLoading(false);
                  }
                }}
                placeholder="Search movies, series, anime..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-[#7C7C8A] outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setResults([]);
                    setLoading(false);
                  }}
                  className="p-1 text-muted-foreground hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={closeSearch}
                className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border border-white/10 text-muted-foreground hover:text-white cursor-pointer"
              >
                ESC
              </button>
            </form>

            {/* Category Switcher Tabs */}
            <div className="flex items-center gap-1 p-1.5 bg-[#121215] border-b border-white/[0.06]">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "movie", label: "Movies" },
                  { id: "series", label: "Series" },
                  { id: "anime", label: "Anime" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={cn(
                    "flex-1 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer",
                    typeFilter === tab.id
                      ? "bg-[#2C2C32] text-white font-semibold shadow-sm"
                      : "text-[#A1A1AA] hover:text-white hover:bg-white/[0.05]"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Live Results */}
            <div className="max-h-[380px] overflow-y-auto p-2 space-y-1">
              {loading ? (
                <div className="py-10 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                  <Loader2 className="w-5 h-5 animate-spin text-[#E2B788]" />
                  <span className="text-xs font-mono uppercase tracking-wider">Searching index...</span>
                </div>
              ) : query.trim() ? (
                results.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    No matching titles for &ldquo;{query}&rdquo;
                  </p>
                ) : (
                  <>
                    {results.slice(0, 7).map((item) => {
                      const href =
                        item.type === MediaType.MOVIE
                          ? `/movies/${item.id}`
                          : item.type === MediaType.ANIME
                            ? `/anime/${item.id}`
                            : `/tv/${item.id}`;
                      return (
                        <Link
                          key={item.id}
                          href={href}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/[0.05] transition-colors group"
                        >
                          <div className="relative w-10 h-14 rounded overflow-hidden bg-surface-elevated border border-white/10 flex-shrink-0">
                            {item.poster ? (
                              <Image
                                src={item.poster}
                                alt={item.title}
                                fill
                                className="object-cover"
                                sizes="40px"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-muted">
                                <Film className="w-4 h-4" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-[#F4F4F5] group-hover:text-[#E2B788] transition-colors truncate">
                              {item.title}
                            </p>
                            <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground mt-0.5">
                              <span className="uppercase">{item.type}</span>
                              {item.year && <span>· {item.year}</span>}
                              {item.rating && (
                                <span className="text-[#E2B788]">· ★ {item.rating.toFixed(1)}</span>
                              )}
                            </div>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-[#E2B788] transition-colors" />
                        </Link>
                      );
                    })}
                    <Link
                      href={`/search?q=${encodeURIComponent(query.trim())}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-center gap-1.5 py-2 text-xs font-mono uppercase tracking-wider text-[#E2B788] hover:bg-white/[0.04] rounded-lg border-t border-white/[0.06] mt-1"
                    >
                      <span>Open full search results</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </>
                )
              ) : (
                <div className="py-5 px-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Type a title or press Enter for advanced filters</span>
                  <Link
                    href="/search"
                    onClick={() => setSearchOpen(false)}
                    className="text-[#E2B788] hover:underline font-mono uppercase text-[11px]"
                  >
                    Full Page →
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
