"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Film, Tv, Sparkles, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  STREAMING_NETWORKS,
  getStreamingNetworkById,
} from "@/lib/networks";
import { MediaGrid } from "@/components/media/MediaGrid";
import type { MediaItem } from "@/providers/core/types";

type CatalogFilter = "all" | "series" | "movie";

export default function NetworkCatalogPage() {
  const params = useParams<{ id: string }>();
  const network = getStreamingNetworkById(params.id);

  const [typeFilter, setTypeFilter] = useState<CatalogFilter>("all");
  const [items, setItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadInitial() {
      setLoading(true);
      setPage(1);
      setHasMore(true);
      try {
        const res = await fetch(
          `/api/media/networks?network=${network.id}&type=${typeFilter}&page=1`
        );
        if (res.ok && active) {
          const data = await res.json();
          const fetched: MediaItem[] = data.items || [];
          setItems(fetched);
          setHasMore(fetched.length >= 12);
        }
      } catch (err) {
        console.error("Failed to load platform catalog:", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, [network.id, typeFilter]);

  const handleLoadMore = async () => {
    if (loadingMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const res = await fetch(
        `/api/media/networks?network=${network.id}&type=${typeFilter}&page=${nextPage}`
      );
      if (res.ok) {
        const data = await res.json();
        const nextItems: MediaItem[] = data.items || [];
        setItems((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const uniqueNew = nextItems.filter((item) => !existingIds.has(item.id));
          if (uniqueNew.length === 0) setHasMore(false);
          return [...prev, ...uniqueNew];
        });
        setPage(nextPage);
        if (nextItems.length < 10) setHasMore(false);
      }
    } catch (err) {
      console.error("Failed to load more platform items:", err);
    } finally {
      setLoadingMore(false);
    }
  };

  const backdropColumns = items.slice(0, 5);

  return (
    <div className="min-h-screen">
      {/* Platform Signature Brand Banner */}
      <section className="relative w-full pt-8 pb-10 overflow-hidden border-b border-white/[0.08] bg-[#08080D]">
        {/* 5-Column Vertical Artwork Backdrop */}
        {backdropColumns.length > 0 && (
          <div
            aria-hidden="true"
            className="absolute inset-0 grid grid-cols-5 opacity-30 pointer-events-none select-none"
          >
            {backdropColumns.map((colItem) => (
              <div
                key={colItem.id}
                className="relative h-full border-r border-black/40 last:border-r-0 overflow-hidden"
              >
                {(colItem.poster || colItem.backdrop) && (
                  <Image
                    src={(colItem.poster || colItem.backdrop)!}
                    alt=""
                    fill
                    className="object-cover object-top"
                    sizes="25vw"
                  />
                )}
              </div>
            ))}
          </div>
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(8,8,13,0.75) 0%, rgba(8,8,13,0.65) 45%, #08080B 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{ background: network.glowBg }}
        />

        <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 space-y-6">
          {/* Back Navigation + Platform Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#111118]/85 hover:bg-[#191924] border border-white/12 text-xs font-semibold uppercase tracking-wider text-zinc-200 transition-colors backdrop-blur-md"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#E2B788]" />
              <span>Back to Home</span>
            </Link>

            <div className="flex items-center gap-1 bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.1] px-2 py-1 shadow-xl shadow-black/40 chamfer-dock overflow-x-auto no-scrollbar">
              {STREAMING_NETWORKS.map((net) => {
                const active = net.id === network.id;
                return (
                  <Link
                    key={net.id}
                    href={`/networks/${net.id}`}
                    title={net.name}
                    className={cn(
                      "px-3 py-1.5 rounded-lg flex items-center justify-center transition-all shrink-0",
                      active
                        ? "bg-[#2C2C32] shadow-sm opacity-100"
                        : "opacity-60 hover:opacity-100 hover:bg-white/[0.04]"
                    )}
                  >
                    <Image
                      src={net.logoSrc}
                      alt={net.name}
                      width={96}
                      height={28}
                      className={cn("h-4 w-auto object-contain", net.logoFilterClass)}
                    />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Official Platform Logo & Filter Bar */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pt-2">
            <div className="space-y-3">
              <Image
                src={network.logoSrc}
                alt={network.name}
                width={320}
                height={110}
                priority
                className={cn(
                  "h-14 sm:h-18 md:h-20 w-auto max-w-[280px] object-contain drop-shadow-[0_10px_28px_rgba(0,0,0,0.8)]",
                  network.logoFilterClass
                )}
              />
              <p className="text-sm sm:text-base text-zinc-300 max-w-xl">
                {network.tagline}
              </p>
            </div>

            {/* Type Filter Tabs */}
            <div className="flex items-center gap-1 bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.1] px-2 py-1 shadow-xl shadow-black/40 chamfer-dock self-start md:self-auto">
              {(
                [
                  { id: "all", label: "All Titles", icon: Sparkles },
                  { id: "series", label: "TV Shows", icon: Tv },
                  { id: "movie", label: "Movies", icon: Film },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const isActive = typeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTypeFilter(tab.id)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer",
                      isActive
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
          </div>
        </div>
      </section>

      {/* Exclusive Platform Grid */}
      <div className="w-full px-4 sm:px-6 lg:px-10 py-10 space-y-10">
        {loading ? (
          <div className="w-full py-24 flex items-center justify-center">
            <Loader2 className="w-9 h-9 text-[#E2B788] animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="w-full py-24 text-center text-zinc-400 text-sm">
            No titles found for {network.name}.
          </div>
        ) : (
          <>
            <MediaGrid items={items} showType={typeFilter === "all"} />

            {hasMore && (
              <div className="flex justify-center pt-4">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2.5 px-7 py-3 bg-[#F4F4F5] hover:bg-white disabled:opacity-60 text-[#08080B] font-bold text-xs sm:text-sm uppercase tracking-wider shadow-[0_0_26px_rgba(244,244,245,0.22)] transition-all active:scale-[0.98] chamfer-cta cursor-pointer"
                >
                  {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{loadingMore ? "Loading..." : "Load More"}</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

