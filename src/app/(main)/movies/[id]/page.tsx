"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { MediaDossierHero } from "@/components/media/MediaDossierHero";
import { CastList } from "@/components/media/CastList";
import { MediaCarousel } from "@/components/media/MediaCarousel";
import { ErrorState } from "@/components/common/EmptyState";
import { MOCK_MOVIES, getAllMedia } from "@/providers/mock/data";
import { useWatchlistStore } from "@/stores/watchlistStore";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import type { MediaItem } from "@/providers/core/types";

export default function MovieDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const { toggleItem, isInList } = useWatchlistStore();
  const { getProgress } = useWatchHistory();
  const [movie, setMovie] = useState<MediaItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMovie() {
      setLoading(true);
      try {
        const res = await fetch(`/api/media/${id}`);
        if (res.ok) {
          const data = await res.json();
          setMovie(data);
        } else {
          const found = MOCK_MOVIES.find((m) => m.id === id);
          setMovie(found || null);
        }
      } catch {
        const found = MOCK_MOVIES.find((m) => m.id === id);
        setMovie(found || null);
      } finally {
        setLoading(false);
      }
    }

    loadMovie();
  }, [id]);

  if (loading) {
    return (
      <div className="w-full h-[65vh] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#E2B788] animate-spin" />
      </div>
    );
  }

  if (!movie) {
    return <ErrorState title="Movie Not Found" message="This movie could not be found." />;
  }

  const recommendations = getAllMedia()
    .filter(
      (m) =>
        m.id !== movie.id &&
        m.genres.some((g) => movie.genres.some((mg) => mg.id === g.id))
    )
    .slice(0, 12);

  const savedProgress = getProgress(movie.id);
  const hasProgress = Boolean(savedProgress && savedProgress.position > 0);
  const playHref = hasProgress
    ? `/watch/${movie.id}?t=${Math.floor(savedProgress!.position)}${savedProgress?.provider ? `&server=${encodeURIComponent(savedProgress.provider)}` : ""}`
    : `/watch/${movie.id}`;
  const playLabel = hasProgress ? "Resume Movie" : "Watch Now";
  const resumeMinutes = hasProgress
    ? Math.floor(savedProgress!.position / 60)
    : undefined;

  return (
    <div className="min-h-screen">
      <MediaDossierHero
        item={movie}
        backHref="/movies"
        backLabel="Back to Movies"
        eyebrowLabel="Feature Film"
        playHref={playHref}
        playLabel={playLabel}
        resumeMinutes={resumeMinutes}
        startOverHref={hasProgress ? `/watch/${movie.id}?t=0` : undefined}
        startOverLabel={hasProgress ? "Start Over" : undefined}
        inList={isInList(movie.id)}
        onToggleList={() => toggleItem(movie)}
        castAnchorId="cast-section"
        secondaryAnchorId={recommendations.length > 0 ? "similar-section" : undefined}
        secondaryAnchorLabel="Similar"
      />

      <div className="w-full px-4 sm:px-6 lg:px-10 pt-10 space-y-14">
        {movie.cast && movie.cast.length > 0 && (
          <section id="cast-section" className="scroll-mt-24">
            <CastList cast={movie.cast} />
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
