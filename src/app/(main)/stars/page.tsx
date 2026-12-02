"use client";

import { useState, useEffect, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, Film, Star, Sparkles, Loader2, User } from "lucide-react";
import { LoadMoreButton } from "@/components/ui/LoadMoreButton";
import { cn } from "@/lib/utils";
import type { StarPerson } from "@/lib/stars";

export default function StarsPage() {
  const [stars, setStars] = useState<StarPerson[]>([]);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"all" | "actor" | "director">("all");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [isSearching, startTransition] = useTransition();

  // Search effect (including empty initial state) with debounce for live TMDB query
  useEffect(() => {
    let active = true;

    if (!search.trim()) {
      fetch("/api/media/stars?page=1")
        .then((r) => r.json())
        .then((data) => {
          if (!active) return;
          if (data.stars) setStars(data.stars);
          setPage(1);
          setHasMore(Boolean(data.hasMore));
        })
        .catch(console.error)
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }

    const timer = setTimeout(() => {
      startTransition(async () => {
        try {
          const res = await fetch(
            `/api/media/stars?q=${encodeURIComponent(search.trim())}&page=1`
          );
          if (res.ok && active) {
            const data = await res.json();
            if (data.stars) setStars(data.stars);
            setPage(1);
            setHasMore(Boolean(data.hasMore));
          }
        } catch (err) {
          console.error("Failed to search stars:", err);
        } finally {
          if (active) setLoading(false);
        }
      });
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const qParam = search.trim()
        ? `&q=${encodeURIComponent(search.trim())}`
        : "";
      const res = await fetch(`/api/media/stars?page=${nextPage}${qParam}`);
      if (res.ok) {
        const data = await res.json();
        const nextStars: StarPerson[] = data.stars || [];
        const currentIds = new Set(stars.map((s) => s.id));
        const uniqueNew = nextStars.filter((s) => !currentIds.has(s.id));
        setStars((prev) => {
          const prevIds = new Set(prev.map((s) => s.id));
          return [...prev, ...nextStars.filter((s) => !prevIds.has(s.id))];
        });
        setPage(nextPage);
        setHasMore(Boolean(data.hasMore) && uniqueNew.length > 0);
      }
    } catch (err) {
      console.error("Failed to load more stars:", err);
    } finally {
      setLoadingMore(false);
    }
  };

  const filtered = stars.filter((s) => {
    if (filterType === "all") return true;
    return s.type === filterType;
  });

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 pt-24 pb-12 space-y-6">
      {/* Header */}
      <div className="pb-3 border-b border-white/[0.06]">
        <h1 className="font-editorial text-3xl font-black text-[#F4F4F5]">
          Star Power
        </h1>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1 bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.1] px-2 py-1 shadow-xl shadow-black/40 chamfer-dock w-full sm:w-auto overflow-x-auto no-scrollbar">
          <button
            onClick={() => setFilterType("all")}
            className={cn(
              "flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap",
              filterType === "all"
                ? "bg-[#2C2C32] text-white shadow-sm"
                : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
            )}
          >
            All Icons
          </button>
          <button
            onClick={() => setFilterType("actor")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap",
              filterType === "actor"
                ? "bg-[#2C2C32] text-white shadow-sm"
                : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
            )}
          >
            <Star className="w-3.5 h-3.5" />
            <span>Actors</span>
          </button>
          <button
            onClick={() => setFilterType("director")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap",
              filterType === "director"
                ? "bg-[#2C2C32] text-white shadow-sm"
                : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
            )}
          >
            <Film className="w-3.5 h-3.5" />
            <span>Directors</span>
          </button>
        </div>

        {/* Search Input with live TMDB connection */}
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#E2B788]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search any actor or director..."
            className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-[#111116] border border-white/[0.12] focus:border-[#E2B788]/60 text-foreground text-sm placeholder:text-muted-foreground outline-none transition-colors"
          />
          {isSearching && (
            <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#E2B788] animate-spin" />
          )}
        </div>
      </div>

      {/* Grid of Stars (HUD Bracket Portrait Frame) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
        {loading
          ? Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[2/3] rounded-lg bg-[#111116] animate-pulse"
              />
            ))
          : filtered.map((star) => (
              <Link
                key={star.id}
                href={`/stars/${star.id}`}
                className="group relative pt-1.5 pb-1 select-none block"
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
                        sizes="(max-width: 768px) 160px, 220px"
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

                    <div className="absolute bottom-0 inset-x-0 p-3 z-10 bg-gradient-to-t from-[#060609] via-[#060609]/92 to-transparent pt-10">
                      <div className="w-6 h-[2px] bg-[#E2B788]/75 group-hover:w-10 group-hover:bg-[#E2B788] transition-all duration-300 mb-1.5" />
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] font-mono uppercase font-bold tracking-[0.2em] text-[#E2B788]">
                          {star.role}
                        </span>
                        <Sparkles className="w-2.5 h-2.5 text-[#E2B788] opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <h3 className="font-editorial font-bold uppercase tracking-wide text-sm sm:text-base text-[#F4F4F5] group-hover:text-[#E2B788] leading-snug transition-colors line-clamp-1 mt-0.5">
                        {star.name}
                      </h3>
                      <p className="text-[10px] font-mono text-zinc-400 line-clamp-1">
                        {star.knownFor}
                      </p>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
      </div>

      {!loading && filtered.length > 0 && hasMore && (
        <LoadMoreButton onClick={handleLoadMore} loading={loadingMore} />
      )}

      {!loading && filtered.length === 0 && (
        <div className="py-16 text-center">
          <p className="text-muted-foreground">No stars found matching &ldquo;{search}&rdquo;</p>
        </div>
      )}
    </div>
  );
}
