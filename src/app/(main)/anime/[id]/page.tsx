"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { MediaDossierHero } from "@/components/media/MediaDossierHero";
import { CastList } from "@/components/media/CastList";
import { EpisodeList } from "@/components/media/EpisodeList";
import { MediaCarousel } from "@/components/media/MediaCarousel";
import { ErrorState } from "@/components/common/EmptyState";
import { useWatchlistStore } from "@/stores/watchlistStore";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { MOCK_ANIME, getAllMedia } from "@/providers/mock/data";
import type { MediaItem } from "@/providers/core/types";

export default function AnimeDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { toggleItem, isInList } = useWatchlistStore();
  const { getProgress } = useWatchHistory();

  const [anime, setAnime] = useState<MediaItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSeason, setActiveSeason] = useState(1);

  useEffect(() => {
    async function loadDetails() {
      setLoading(true);
      try {
        const res = await fetch(`/api/media/${id}`);
        if (res.ok) {
          const data = await res.json();
          setAnime(data);
        } else {
          const found = MOCK_ANIME.find((m) => m.id === id);
          setAnime(found || null);
        }
      } catch {
        const found = MOCK_ANIME.find((m) => m.id === id);
        setAnime(found || null);
      } finally {
        setLoading(false);
      }
    }

    loadDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="w-full h-[65vh] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#E2B788] animate-spin" />
      </div>
    );
  }

  if (!anime) {
    return <ErrorState title="Anime Not Found" message="This anime could not be found." />;
  }

  const selectedSeason =
    anime.seasons?.find((s) => s.seasonNumber === activeSeason) || anime.seasons?.[0];
  const episodes = selectedSeason?.episodes || [];
  const recommendations = getAllMedia()
    .filter(
      (m) =>
        m.id !== anime.id &&
        m.genres.some((g) => anime.genres.some((ag) => ag.id === g.id))
    )
    .slice(0, 12);

  const savedProgress = getProgress(anime.id);
  const hasProgress = Boolean(
    savedProgress && (savedProgress.position > 0 || savedProgress.episodeId)
  );
  const defaultEpisodeId = episodes[0]?.id || "ep-1";

  const playHref = hasProgress
    ? `/watch/${anime.id}?episode=${encodeURIComponent(
        savedProgress!.episodeId || defaultEpisodeId
      )}&t=${Math.floor(savedProgress!.position || 0)}${savedProgress?.provider ? `&server=${encodeURIComponent(savedProgress.provider)}` : ""}`
    : `/watch/${anime.id}?episode=${encodeURIComponent(defaultEpisodeId)}`;

  const playLabel = hasProgress
    ? savedProgress!.episodeNumber
      ? `Resume Ep ${savedProgress!.episodeNumber}`
      : "Resume Watching"
    : "Watch Now";

  const resumeMinutes = hasProgress
    ? Math.floor((savedProgress!.position || 0) / 60)
    : undefined;

  const hasSeasons = Boolean(anime.seasons && anime.seasons.length > 0);

  return (
    <div className="min-h-screen">
      <MediaDossierHero
        item={anime}
        backHref="/anime"
        backLabel="Back to Anime"
        eyebrowLabel={anime.studios?.[0]?.name || "Anime Series"}
        playHref={playHref}
        playLabel={playLabel}
        resumeMinutes={resumeMinutes}
        startOverHref={
          hasProgress
            ? `/watch/${anime.id}?episode=${encodeURIComponent(defaultEpisodeId)}&t=0`
            : undefined
        }
        startOverLabel={hasProgress ? "Start from Ep 1" : undefined}
        inList={isInList(anime.id)}
        onToggleList={() => toggleItem(anime)}
        castAnchorId="cast-section"
        secondaryAnchorId={
          hasSeasons
            ? "episodes-section"
            : recommendations.length > 0
            ? "similar-section"
            : undefined
        }
        secondaryAnchorLabel={hasSeasons ? "Episodes" : "Similar"}
      />

      <div className="w-full px-4 sm:px-6 lg:px-10 pt-10 space-y-14">
        {anime.cast && anime.cast.length > 0 && (
          <section id="cast-section" className="scroll-mt-24">
            <CastList cast={anime.cast} />
          </section>
        )}

        {hasSeasons && (
          <section id="episodes-section" className="scroll-mt-24">
            <EpisodeList
              seasons={anime.seasons!}
              activeSeason={activeSeason}
              onSeasonChange={setActiveSeason}
              episodes={episodes}
            />
          </section>
        )}

        {recommendations.length > 0 && (
          <section id="similar-section" className="scroll-mt-24">
            <MediaCarousel title="You Might Also Like" items={recommendations} showType />
          </section>
        )}
      </div>

      <div className="h-16" />
    </div>
  );
}
