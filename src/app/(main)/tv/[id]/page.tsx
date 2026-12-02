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
import { MOCK_SERIES, MOCK_EPISODES, getAllMedia } from "@/providers/mock/data";
import type { MediaItem, Episode } from "@/providers/core/types";

export default function SeriesDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { toggleItem, isInList } = useWatchlistStore();
  const { getProgress } = useWatchHistory();

  const [series, setSeries] = useState<MediaItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSeason, setActiveSeason] = useState(1);
  const [seasonEpisodes, setSeasonEpisodes] = useState<Episode[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState(false);

  useEffect(() => {
    async function loadSeries() {
      setLoading(true);
      try {
        const res = await fetch(`/api/media/${id}`);
        if (res.ok) {
          const data = await res.json();
          setSeries(data);
        } else {
          const found = MOCK_SERIES.find((m) => m.id === id);
          setSeries(found || null);
        }
      } catch {
        const found = MOCK_SERIES.find((m) => m.id === id);
        setSeries(found || null);
      } finally {
        setLoading(false);
      }
    }

    loadSeries();
  }, [id]);

  useEffect(() => {
    async function loadEpisodes() {
      if (!series) return;
      setEpisodesLoading(true);
      try {
        const res = await fetch(`/api/media/${id}/episodes?season=${activeSeason}`);
        if (res.ok) {
          const data = await res.json();
          if (data.episodes && data.episodes.length > 0) {
            setSeasonEpisodes(data.episodes);
            return;
          }
        }
        const fallback = MOCK_EPISODES[`${id}:${activeSeason}`] || [];
        setSeasonEpisodes(fallback);
      } catch {
        const fallback = MOCK_EPISODES[`${id}:${activeSeason}`] || [];
        setSeasonEpisodes(fallback);
      } finally {
        setEpisodesLoading(false);
      }
    }

    loadEpisodes();
  }, [id, series, activeSeason]);

  if (loading) {
    return (
      <div className="w-full h-[65vh] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#E2B788] animate-spin" />
      </div>
    );
  }

  if (!series) {
    return <ErrorState title="Series Not Found" message="This series could not be found." />;
  }

  const recommendations = getAllMedia()
    .filter(
      (m) =>
        m.id !== series.id &&
        m.genres.some((g) => series.genres.some((sg) => sg.id === g.id))
    )
    .slice(0, 12);

  const savedProgress = getProgress(series.id);
  const hasProgress = Boolean(
    savedProgress && (savedProgress.position > 0 || savedProgress.episodeId)
  );
  const defaultEpisodeId = seasonEpisodes[0]?.id || `ep-${activeSeason}-1`;

  const playHref = hasProgress
    ? `/watch/${series.id}?episode=${encodeURIComponent(
        savedProgress!.episodeId || defaultEpisodeId
      )}&t=${Math.floor(savedProgress!.position || 0)}${savedProgress?.provider ? `&server=${encodeURIComponent(savedProgress.provider)}` : ""}`
    : `/watch/${series.id}?episode=${encodeURIComponent(defaultEpisodeId)}`;

  const playLabel = hasProgress
    ? savedProgress!.seasonNumber && savedProgress!.episodeNumber
      ? `Resume S${savedProgress!.seasonNumber}:E${savedProgress!.episodeNumber}`
      : savedProgress!.episodeNumber
      ? `Resume Ep ${savedProgress!.episodeNumber}`
      : "Resume Watching"
    : "Watch Now";

  const resumeMinutes = hasProgress
    ? Math.floor((savedProgress!.position || 0) / 60)
    : undefined;

  const hasSeasons = Boolean(series.seasons && series.seasons.length > 0);

  return (
    <div className="min-h-screen">
      <MediaDossierHero
        item={series}
        backHref="/tv"
        backLabel="Back to TV Shows"
        eyebrowLabel="Television Series"
        playHref={playHref}
        playLabel={playLabel}
        resumeMinutes={resumeMinutes}
        startOverHref={
          hasProgress
            ? `/watch/${series.id}?episode=${encodeURIComponent(
                seasonEpisodes[0]?.id || "ep-1-1"
              )}&t=0`
            : undefined
        }
        startOverLabel={hasProgress ? "Start from Ep 1" : undefined}
        inList={isInList(series.id)}
        onToggleList={() => toggleItem(series)}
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
        {series.cast && series.cast.length > 0 && (
          <section id="cast-section" className="scroll-mt-24">
            <CastList cast={series.cast} />
          </section>
        )}

        {hasSeasons && (
          <section id="episodes-section" className="scroll-mt-24">
            <EpisodeList
              seasons={series.seasons!}
              activeSeason={activeSeason}
              onSeasonChange={setActiveSeason}
              episodes={seasonEpisodes}
              loading={episodesLoading}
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
