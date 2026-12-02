"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Film, Video, Star, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MediaCard } from "@/components/media/MediaCard";
import { cn } from "@/lib/utils";
import { MediaType } from "@/providers/core/types";
import type { MediaItem } from "@/providers/core/types";

interface StarData {
  star: {
    id: string;
    tmdbId: number;
    name: string;
    biography: string;
    birthday?: string;
    placeOfBirth?: string;
    profileImage: string;
    role: "FEATURING" | "FROM";
    knownFor: string;
    isDirector: boolean;
  };
  directed: MediaItem[];
  starred: MediaItem[];
}

export default function StarDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<StarData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"directed" | "movies" | "shows">("directed");

  useEffect(() => {
    async function loadStar() {
      if (!params.id) return;
      setLoading(true);
      try {
        const nameParam =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("name")
            : null;
        const queryStr = nameParam ? `?name=${encodeURIComponent(nameParam)}` : "";
        const res = await fetch(`/api/media/stars/${params.id}${queryStr}`);
        if (res.ok) {
          const json: StarData = await res.json();
          setData(json);
          const hasMovies = json.starred.some((m) => m.type === MediaType.MOVIE);
          const hasShows = json.starred.some((m) => m.type === MediaType.SERIES);
          if (json.star?.isDirector && json.directed.length > 0) {
            setActiveTab("directed");
          } else if (hasMovies) {
            setActiveTab("movies");
          } else if (hasShows) {
            setActiveTab("shows");
          } else if (json.directed.length > 0) {
            setActiveTab("directed");
          }
        }
      } catch (err) {
        console.error("Failed to load star details:", err);
      } finally {
        setLoading(false);
      }
    }
    loadStar();
  }, [params.id]);

  if (loading) {
    return (
      <div className="w-full min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#E2B788] animate-spin" />
      </div>
    );
  }

  if (!data || !data.star) {
    return (
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Star not found.</p>
        <Link href="/stars">
          <Button variant="secondary">Back to Star Power</Button>
        </Link>
      </div>
    );
  }

  const { star, directed, starred } = data;

  const starringMovies = starred.filter((item) => item.type === MediaType.MOVIE);
  const starringShows = starred.filter((item) => item.type === MediaType.SERIES);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 pt-8 pb-12 space-y-10">
      {/* Back Button */}
      <button
        onClick={() => router.back()}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#111116] hover:bg-[#191922] border border-white/15 text-xs font-mono uppercase tracking-wider text-zinc-200 hover:text-[#E2B788] transition-all cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Stars</span>
      </button>

      {/* Hero Profile Dossier Banner */}
      <div className="relative rounded-xl overflow-hidden bg-gradient-to-r from-[#0E0E14] via-[#12121A] to-[#0B0B10] border border-white/[0.1] p-6 md:p-10 shadow-2xl">
        <span className="pointer-events-none absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#E2B788]" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#E2B788]" />
        <div className="absolute inset-0 hud-grid-bg opacity-30 pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row gap-8 items-start">
          {/* Portrait Image */}
          <div className="relative w-44 md:w-56 aspect-[2/3] rounded-lg overflow-hidden flex-shrink-0 shadow-2xl border border-white/15 bg-[#111116]">
            {star.profileImage ? (
              <Image
                src={star.profileImage}
                alt={star.name}
                fill
                className="object-cover object-top"
                sizes="(max-width: 768px) 176px, 224px"
                priority
              />
            ) : (
              <div className="w-full h-full bg-[#16161E] flex items-center justify-center">
                <Star className="w-12 h-12 text-muted" />
              </div>
            )}
          </div>

          {/* Info Details */}
          <div className="flex-1 space-y-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#E2B788]/15 border border-[#E2B788]/35 text-[#E2B788] text-[11px] font-mono uppercase tracking-widest font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{star.isDirector ? "Visionary Director" : "Acclaimed Star"}</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-editorial font-black text-[#F4F4F5] tracking-tight">
                {star.name}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-xs md:text-sm font-mono text-muted-foreground">
                {star.knownFor && (
                  <span className="font-medium text-zinc-300">
                    Primary: {star.knownFor}
                  </span>
                )}
                {star.birthday && <span>/ Born: {star.birthday}</span>}
                {star.placeOfBirth && <span>/ {star.placeOfBirth}</span>}
              </div>
            </div>

            {star.biography ? (
              <p className="text-sm text-[#C4C4D0] leading-relaxed line-clamp-4 max-w-4xl">
                {star.biography}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                Explore the complete collection of titles featuring or directed by {star.name}.
              </p>
            )}

            {/* Stats Pills */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {directed.length > 0 && (
                <div className="px-4 py-2 rounded-lg bg-[#16161F] border border-white/10 text-xs font-mono text-zinc-200">
                  <span className="text-[#E2B788] font-bold mr-1.5">{directed.length}</span>
                  Directed Works
                </div>
              )}
              {starringMovies.length > 0 && (
                <div className="px-4 py-2 rounded-lg bg-[#16161F] border border-white/10 text-xs font-mono text-zinc-200">
                  <span className="text-[#E2B788] font-bold mr-1.5">{starringMovies.length}</span>
                  Starring Films
                </div>
              )}
              {starringShows.length > 0 && (
                <div className="px-4 py-2 rounded-lg bg-[#16161F] border border-white/10 text-xs font-mono text-zinc-200">
                  <span className="text-[#E2B788] font-bold mr-1.5">{starringShows.length}</span>
                  TV Shows
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filmography Section */}
      <div className="space-y-8">
        <div className="inline-flex items-center gap-1 bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.1] px-2 py-1 shadow-xl shadow-black/40 chamfer-dock overflow-x-auto no-scrollbar">
          {starringMovies.length > 0 && (
            <button
              onClick={() => setActiveTab("movies")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap",
                activeTab === "movies"
                  ? "bg-[#2C2C32] text-white shadow-sm"
                  : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
              )}
            >
              <Video className="w-3.5 h-3.5" />
              <span>Starring Movies</span>
              <span className={cn("text-[11px] font-mono", activeTab === "movies" ? "text-zinc-300" : "text-zinc-500")}>
                ({starringMovies.length})
              </span>
            </button>
          )}

          {starringShows.length > 0 && (
            <button
              onClick={() => setActiveTab("shows")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap",
                activeTab === "shows"
                  ? "bg-[#2C2C32] text-white shadow-sm"
                  : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
              )}
            >
              <Star className="w-3.5 h-3.5" />
              <span>TV Series</span>
              <span className={cn("text-[11px] font-mono", activeTab === "shows" ? "text-zinc-300" : "text-zinc-500")}>
                ({starringShows.length})
              </span>
            </button>
          )}

          {directed.length > 0 && (
            <button
              onClick={() => setActiveTab("directed")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap",
                activeTab === "directed"
                  ? "bg-[#2C2C32] text-white shadow-sm"
                  : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.04]"
              )}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Directed Works</span>
              <span className={cn("text-[11px] font-mono", activeTab === "directed" ? "text-zinc-300" : "text-zinc-500")}>
                ({directed.length})
              </span>
            </button>
          )}
        </div>

        {/* Tab Content Display */}
        {activeTab === "directed" && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold text-foreground">
              Films & Shows Directed by {star.name}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
              {directed.map((item) => (
                <MediaCard key={item.id} item={item} showType />
              ))}
            </div>
          </div>
        )}

        {activeTab === "movies" && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold text-foreground">
              Feature Films Starring {star.name}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
              {starringMovies.map((item) => (
                <MediaCard key={item.id} item={item} showType />
              ))}
            </div>
          </div>
        )}

        {activeTab === "shows" && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold text-foreground">
              TV Shows Featuring {star.name}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
              {starringShows.map((item) => (
                <MediaCard key={item.id} item={item} showType />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
