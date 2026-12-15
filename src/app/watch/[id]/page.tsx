"use client";

import { use, useEffect, useState, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { VideoPlayer } from "@/components/player/VideoPlayer";
import { vidlinkProvider } from "@/providers/vidlink/provider";
import { vidyProvider } from "@/providers/vidy/provider";
import { vidRiftProvider } from "@/providers/vidrift/provider";
import { atlanticProvider } from "@/providers/atlantic/provider";
import { discoveredEmbedProviders } from "@/providers/embeds/providers";
import { cineProProvider } from "@/providers/cinepro/provider";
import { debridProvider } from "@/providers/debrid/provider";
import { cineruvProvider } from "@/providers/cineruv/provider";
import { useHistoryStore } from "@/stores/historyStore";
import { useUserStore } from "@/stores/userStore";
import { parseEpisodeInfo } from "@/lib/utils";
import { MediaType, Quality, StreamType, type Stream, type MediaItem, type Episode, type ProviderHealthStatus } from "@/providers/core/types";
import { PROVIDER_PROBE_TARGETS, classifyProviderLatency } from "@/providers/health";
import { MOCK_EPISODES } from "@/providers/mock/data";

const GLOBAL_PROVIDER_KEY = "revara_global_preferred_provider";
const HEALTH_CACHE_KEY = "revara_provider_health_v6";
const HEALTH_CACHE_TTL_MS = 180_000;
const BROWSER_PROBE_TIMEOUT_MS = 4_500;

interface CachedHealthEntry {
  status: ProviderHealthStatus;
  latencyMs: number;
}

const STATUS_RANK: Record<ProviderHealthStatus, number> = {
  fast: 0,
  moderate: 1,
  slow: 2,
  down: 3,
};

async function probeUrlNoCors(url: string): Promise<{ ok: boolean; latencyMs: number }> {
  const started = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), BROWSER_PROBE_TIMEOUT_MS);
    await fetch(url, {
      method: "GET",
      mode: "no-cors",
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);
    return { ok: true, latencyMs: Date.now() - started };
  } catch {
    return { ok: false, latencyMs: Date.now() - started };
  }
}

async function probeProvidersInBrowser(): Promise<Record<string, CachedHealthEntry> | null> {
  const entries = await Promise.all(
    PROVIDER_PROBE_TARGETS.map(async (target) => {
      const [embedRes, backendRes] = await Promise.all([
        probeUrlNoCors(target.url),
        target.backendUrl ? probeUrlNoCors(target.backendUrl) : Promise.resolve(null),
      ]);
      const ok = backendRes ? embedRes.ok && backendRes.ok : embedRes.ok;
      const latencyMs = backendRes
        ? Math.max(embedRes.latencyMs, backendRes.latencyMs)
        : embedRes.latencyMs;
      return {
        provider: target.provider,
        status: classifyProviderLatency(ok, latencyMs),
        latencyMs,
        ok,
      };
    })
  );

  if (!entries.some((e) => e.ok)) return null;

  const healthMap: Record<string, CachedHealthEntry> = {};
  for (const entry of entries) {
    healthMap[entry.provider] = { status: entry.status, latencyMs: entry.latencyMs };
  }
  return healthMap;
}

function readCachedHealth(): Record<string, CachedHealthEntry> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(HEALTH_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      checkedAt: number;
      health: Record<string, CachedHealthEntry>;
    };
    if (parsed?.health && Date.now() - parsed.checkedAt < HEALTH_CACHE_TTL_MS) {
      return parsed.health;
    }
  } catch {}
  return null;
}

async function fetchProviderHealth(): Promise<Record<string, CachedHealthEntry> | null> {
  if (typeof window === "undefined") return null;
  const cached = readCachedHealth();
  if (cached) return cached;

  let resolvedHealth: Record<string, CachedHealthEntry> | null = null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5_000);
    const res = await fetch("/api/providers/health", { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        checkedAt: number;
        health?: Record<string, CachedHealthEntry> | null;
      };
      if (data?.health && Object.values(data.health).some((h) => h.status !== "down")) {
        resolvedHealth = data.health;
      }
    }
  } catch {}

  if (!resolvedHealth) {
    resolvedHealth = await probeProvidersInBrowser();
  }

  if (resolvedHealth) {
    try {
      sessionStorage.setItem(
        HEALTH_CACHE_KEY,
        JSON.stringify({ checkedAt: Date.now(), health: resolvedHealth })
      );
    } catch {}
  }

  return resolvedHealth;
}

function rankStreamsByHealth(
  streams: Stream[],
  health: Record<string, CachedHealthEntry> | null
): Stream[] {
  const enriched = streams.map((s) => {
    const entry = health?.[s.provider];
    return entry
      ? { ...s, healthStatus: entry.status, latencyMs: entry.latencyMs }
      : s;
  });

  return enriched
    .map((stream, index) => ({ stream, index }))
    .sort((a, b) => {
      // Keep zero-buffer Debrid CDN streams first, then direct zero-proxy HD HLS streams
      const aTier =
        a.stream.provider === "debrid"
          ? 0
          : a.stream.isHls &&
              a.stream.type === StreamType.HLS &&
              a.stream.healthStatus !== "down" &&
              a.stream.quality !== Quality.Q480 &&
              a.stream.quality !== Quality.Q360
            ? 1
            : 2;
      const bTier =
        b.stream.provider === "debrid"
          ? 0
          : b.stream.isHls &&
              b.stream.type === StreamType.HLS &&
              b.stream.healthStatus !== "down" &&
              b.stream.quality !== Quality.Q480 &&
              b.stream.quality !== Quality.Q360
            ? 1
            : 2;
      if (aTier !== bTier) return aTier - bTier;

      const aRank = a.stream.healthStatus ? STATUS_RANK[a.stream.healthStatus] : 1;
      const bRank = b.stream.healthStatus ? STATUS_RANK[b.stream.healthStatus] : 1;
      if (aRank !== bRank) return aRank - bRank;

      const aLat = a.stream.latencyMs ?? 5000;
      const bLat = b.stream.latencyMs ?? 5000;
      if (aLat !== bLat) return aLat - bLat;

      return a.index - b.index;
    })
    .map((item) => item.stream);
}

function getMediaProviderKey(mediaId: string): string {
  return `revara_preferred_provider_${mediaId}`;
}

function readStoredMediaProvider(mediaId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return (
      localStorage.getItem(getMediaProviderKey(mediaId)) ||
      sessionStorage.getItem(getMediaProviderKey(mediaId)) ||
      null
    );
  } catch {
    return null;
  }
}

function readGlobalPreferredProvider(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(GLOBAL_PROVIDER_KEY) || null;
  } catch {
    return null;
  }
}

function saveExplicitProvider(mediaId: string, provider: string) {
  if (typeof window === "undefined" || !provider) return;
  try {
    localStorage.setItem(getMediaProviderKey(mediaId), provider);
    localStorage.setItem(GLOBAL_PROVIDER_KEY, provider);
    sessionStorage.setItem(getMediaProviderKey(mediaId), provider);
  } catch {}
}

export default function WatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const episodeId = searchParams.get("episode") || undefined;
  const timeParam = searchParams.get("t");
  const serverParam = searchParams.get("server") || searchParams.get("provider") || undefined;
  const parsedTime = timeParam ? parseInt(timeParam, 10) : undefined;

  const [media, setMedia] = useState<MediaItem | null>(null);
  const getProgress = useHistoryStore((s) => s.getProgress);

  const parsedEp = parseEpisodeInfo(episodeId);
  const [activeSeason, setActiveSeason] = useState<number>(() => parsedEp.season || 1);
  const [seasonEpisodes, setSeasonEpisodes] = useState<Episode[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState(false);

  useEffect(() => {
    if (episodeId) {
      const info = parseEpisodeInfo(episodeId);
      if (info.season && info.season !== activeSeason) {
        setActiveSeason(info.season);
      }
    }
  }, [episodeId, activeSeason]);

  useEffect(() => {
    async function fetchMedia() {
      if (!media) {
        try {
          const res = await fetch(`/api/media/${id}`);
          if (res.ok) {
            const data = await res.json();
            setMedia(data);
          }
        } catch (err) {
          console.error("Error loading watch media:", err);
        }
      }
    }
    fetchMedia();
  }, [id, media]);

  useEffect(() => {
    if (!media || media.type === MediaType.MOVIE) {
      setSeasonEpisodes([]);
      return;
    }

    let isMounted = true;
    async function loadEpisodes() {
      const localSeason = media?.seasons?.find((s) => s.seasonNumber === activeSeason);
      if (localSeason?.episodes && localSeason.episodes.length > 0) {
        if (isMounted) {
          setSeasonEpisodes(localSeason.episodes);
          setEpisodesLoading(false);
        }
        return;
      }

      setEpisodesLoading(true);
      try {
        const res = await fetch(`/api/media/${id}/episodes?season=${activeSeason}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.episodes && data.episodes.length > 0) {
            setSeasonEpisodes(data.episodes);
            setEpisodesLoading(false);
            return;
          }
        }
        const fallback = MOCK_EPISODES[`${id}:${activeSeason}`] || [];
        if (isMounted) setSeasonEpisodes(fallback);
      } catch {
        const fallback = MOCK_EPISODES[`${id}:${activeSeason}`] || [];
        if (isMounted) setSeasonEpisodes(fallback);
      } finally {
        if (isMounted) setEpisodesLoading(false);
      }
    }

    loadEpisodes();
    return () => {
      isMounted = false;
    };
  }, [id, media, activeSeason]);

  // Auto-redirect to saved episode or first episode if watching a series without ?episode=
  const savedSeriesProgress = getProgress(id, episodeId);
  useEffect(() => {
    if (!media || media.type === MediaType.MOVIE || episodeId) return;

    const currentServer = serverParam || readStoredMediaProvider(id);
    const serverQuery = currentServer ? `&server=${encodeURIComponent(currentServer)}` : "";

    if (savedSeriesProgress?.episodeId) {
      router.replace(
        `/watch/${id}?episode=${encodeURIComponent(savedSeriesProgress.episodeId)}${serverQuery}&t=${Math.floor(savedSeriesProgress.position || 0)}`
      );
      return;
    }

    if (seasonEpisodes.length > 0) {
      router.replace(
        `/watch/${id}?episode=${encodeURIComponent(seasonEpisodes[0].id)}${serverQuery}&t=0`
      );
    }
  }, [media, episodeId, savedSeriesProgress, seasonEpisodes, id, router, serverParam]);

  const activeEpisodeKey = `${id}::${episodeId || "movie"}`;

  return (
    <WatchEpisodeSession
      key={activeEpisodeKey}
      id={id}
      episodeId={episodeId}
      parsedTime={parsedTime}
      serverParam={serverParam}
      media={media}
      activeSeason={activeSeason}
      onSelectSeason={setActiveSeason}
      seasonEpisodes={seasonEpisodes}
      episodesLoading={episodesLoading}
    />
  );
}

interface WatchEpisodeSessionProps {
  id: string;
  episodeId?: string;
  parsedTime?: number;
  serverParam?: string;
  media: MediaItem | null;
  activeSeason: number;
  onSelectSeason: (seasonNumber: number) => void;
  seasonEpisodes: Episode[];
  episodesLoading: boolean;
}

function WatchEpisodeSession({
  id,
  episodeId,
  parsedTime,
  serverParam,
  media,
  activeSeason,
  onSelectSeason,
  seasonEpisodes,
  episodesLoading,
}: WatchEpisodeSessionProps) {
  const router = useRouter();
  const getProgress = useHistoryStore((s) => s.getProgress);
  const recordProgress = useHistoryStore((s) => s.saveProgress);
  const { debridApiKey, debridProvider: debridService } = useUserStore();

  const [availableStreams, setAvailableStreams] = useState<Stream[]>([]);
  const [currentStream, setCurrentStream] = useState<Stream | null>(null);
  const [loadedStreamKey, setLoadedStreamKey] = useState<string>("");

  const [preferredProvider, setPreferredProvider] = useState<string | null>(() => {
    if (serverParam) return serverParam;
    return readStoredMediaProvider(id);
  });

  // Lock initial resume target ONCE when entering this episode/movie so live progress
  // writes never mutate anchorPoint into a mid-playback popup or freeze tracking.
  const [resumeState, setResumeState] = useState<{
    decision: "pending" | "resumed" | "dismissed";
    anchorPoint: number;
  }>(() => {
    if (parsedTime === 0) {
      return { decision: "dismissed", anchorPoint: 0 };
    }
    const saved = useHistoryStore.getState().getProgress(id, episodeId);
    const pos =
      parsedTime !== undefined && !isNaN(parsedTime) && parsedTime > 0
        ? Math.floor(parsedTime)
        : Math.floor(saved?.position || 0);
    return {
      decision: pos > 0 ? "pending" : "dismissed",
      anchorPoint: pos,
    };
  });

  const preferredProviderRef = useRef<string | null>(preferredProvider);
  const lastLiveReportRef = useRef<number>(0);
  const latestPositionRef = useRef<number>(resumeState.anchorPoint);
  const pendingPlaybackPosRef = useRef<number>(0);
  const lastTickWallTimeRef = useRef<number>(0);
  const resumedWallTimeRef = useRef<number>(0);
  const postResumeSeekConfirmedRef = useRef<boolean>(false);
  const resumeDecisionRef = useRef(resumeState.decision);

  useEffect(() => {
    preferredProviderRef.current = preferredProvider;
  }, [preferredProvider]);

  useEffect(() => {
    resumeDecisionRef.current = resumeState.decision;
  }, [resumeState.decision]);

  useEffect(() => {
    if (serverParam && serverParam !== preferredProvider) {
      setPreferredProvider(serverParam);
      preferredProviderRef.current = serverParam;
      saveExplicitProvider(id, serverParam);
    }
  }, [serverParam, id, preferredProvider]);

  const parsedEp = parseEpisodeInfo(episodeId);
  const startAt = parsedTime === 0 ? 0 : resumeState.anchorPoint;

  // Find active episode object
  let activeEpisode: Episode | undefined = seasonEpisodes.find(
    (e) => e.id === episodeId || (e.seasonNumber === parsedEp.season && e.episodeNumber === parsedEp.episode)
  );

  if (!activeEpisode && media?.seasons) {
    for (const season of media.seasons) {
      const ep = season.episodes?.find(
        (e) => e.id === episodeId || (e.seasonNumber === parsedEp.season && e.episodeNumber === parsedEp.episode)
      );
      if (ep) {
        activeEpisode = ep;
        break;
      }
    }
  }

  // Compute Next Episode
  const currentIndex = seasonEpisodes.findIndex(
    (e) => e.id === episodeId || (e.seasonNumber === parsedEp.season && e.episodeNumber === parsedEp.episode)
  );

  let nextEpisode: Episode | undefined;
  let hasNextEpisode = false;
  let nextEpisodeLabel = "";

  if (currentIndex !== -1 && currentIndex < seasonEpisodes.length - 1) {
    nextEpisode = seasonEpisodes[currentIndex + 1];
    hasNextEpisode = true;
    nextEpisodeLabel = `S${nextEpisode.seasonNumber} E${nextEpisode.episodeNumber}: ${nextEpisode.title}`;
  } else if (media?.seasons && (currentIndex === seasonEpisodes.length - 1 || (currentIndex === -1 && seasonEpisodes.length > 0))) {
    const nextSeason = media.seasons.find((s) => s.seasonNumber === (parsedEp.season || 1) + 1);
    if (nextSeason) {
      hasNextEpisode = true;
      nextEpisodeLabel = `Season ${nextSeason.seasonNumber} Episode 1`;
    }
  }

  // Episode metadata for progress recording
  const epMeta = episodeId
    ? {
        seasonNumber: activeEpisode?.seasonNumber || parsedEp.season,
        episodeNumber: activeEpisode?.episodeNumber || parsedEp.episode,
        episodeTitle: activeEpisode?.title || `Episode ${parsedEp.episode}`,
      }
    : {};

  // Avoid loading/recording movie progress temporarily while series URL redirects to ?episode=
  const isSeriesAwaitingEpisode = Boolean(media && media.type !== MediaType.MOVIE && !episodeId);

  const activeStreamKey = `${id}::${episodeId || "movie"}`;

  useEffect(() => {
    if (isSeriesAwaitingEpisode) return;

    let active = true;
    const requestKey = `${id}::${episodeId || "movie"}`;

    async function loadStreams() {
      const topEmbedIds = ["vumetokumo", "zxcstream", "vumeto", "vidcore", "cinesrc", "vidfast"];
      const topEmbeds = topEmbedIds
        .map((eid) => discoveredEmbedProviders.find((p) => p.id === eid))
        .filter((p): p is (typeof discoveredEmbedProviders)[number] => Boolean(p));
      const additionalEmbeds = discoveredEmbedProviders.filter(
        (p) => !topEmbedIds.includes(p.id)
      );

      const results = await Promise.allSettled([
        debridProvider.getStreams(
          id,
          episodeId,
          media?.externalIds?.imdbId,
          debridApiKey,
          debridService
        ),
        cineruvProvider.getStreams(id, episodeId, media?.externalIds?.tmdbId),
        atlanticProvider.getStreams(id, episodeId),
        ...topEmbeds.map((provider) => provider.getStreams(id, episodeId)),
        vidyProvider.getStreams(id, episodeId),
        cineProProvider.getStreams(id, episodeId),
        vidlinkProvider.getStreams(id, episodeId),
        ...additionalEmbeds.map((provider) => provider.getStreams(id, episodeId)),
        vidRiftProvider.getStreams(id, episodeId),
      ]);

      if (!active) return;

      const rawStreams: Stream[] = [];
      results.forEach((res) => {
        if (res.status === "fulfilled" && Array.isArray(res.value)) {
          rawStreams.push(...res.value);
        }
      });

      const cachedHealth = readCachedHealth();
      const streams = rankStreamsByHealth(rawStreams, cachedHealth);
      setAvailableStreams(streams);

      // Preserve user's explicit per-title source selection across reloads, back navigation, and episodes
      // unless it is offline/down. Only apply the global default when it is currently fast or moderate,
      // so a previously selected slow/buffering server never traps unrelated titles.
      const epSavedProvider = getProgress(id, episodeId)?.provider;
      const seriesSavedProvider = getProgress(id)?.provider;
      const explicitTarget =
        serverParam ||
        preferredProviderRef.current ||
        readStoredMediaProvider(id) ||
        epSavedProvider ||
        seriesSavedProvider;

      let matchedStream: Stream | undefined;
      if (explicitTarget) {
        const candidate = streams.find(
          (s) => s.provider.toLowerCase() === explicitTarget.toLowerCase()
        );
        if (candidate && (serverParam || candidate.healthStatus !== "down")) {
          matchedStream = candidate;
        }
      } else {
        const globalTarget = readGlobalPreferredProvider();
        if (globalTarget) {
          const candidate = streams.find(
            (s) => s.provider.toLowerCase() === globalTarget.toLowerCase()
          );
          if (
            candidate &&
            candidate.healthStatus !== "down" &&
            candidate.healthStatus !== "slow"
          ) {
            matchedStream = candidate;
          }
        }
      }

      const chosenStream = matchedStream || streams[0] || null;
      setCurrentStream(chosenStream);
      setLoadedStreamKey(requestKey);

      if (chosenStream && matchedStream) {
        preferredProviderRef.current = chosenStream.provider;
        setPreferredProvider(chosenStream.provider);
      }

      // If health cache was cold, refresh live badges & dropdown ordering in background
      // without interrupting or reloading the currently playing stream.
      if (!cachedHealth) {
        fetchProviderHealth().then((liveHealth) => {
          if (!active || !liveHealth) return;
          setAvailableStreams((prev) => rankStreamsByHealth(prev, liveHealth));
        });
      }
    }

    loadStreams();
    return () => {
      active = false;
    };
  }, [id, episodeId, media, debridApiKey, debridService, serverParam, isSeriesAwaitingEpisode, getProgress]);

  const isStreamPending = isSeriesAwaitingEpisode || loadedStreamKey !== activeStreamKey;
  const streamMatchesEpisode = !isStreamPending && Boolean(currentStream);
  const estimatedRuntimeSeconds =
    (activeEpisode?.runtime ||
      media?.runtime ||
      (media?.type === MediaType.MOVIE ? 110 : 42)) * 60;

  // Record initial Continue Watching presence once stream matches current episode
  useEffect(() => {
    if (!media || !streamMatchesEpisode) return;
    lastLiveReportRef.current = 0;
    lastTickWallTimeRef.current = Date.now();
    const totalDur = estimatedRuntimeSeconds;
    const existing = getProgress(id, episodeId);
    const initialPos = startAt > 0 ? startAt : existing?.position || 0;
    latestPositionRef.current = initialPos;
    const initialPct =
      initialPos > 0 ? Math.min(Math.max(Math.round((initialPos / totalDur) * 100), 1), 94) : 1;

    recordProgress(media, {
      mediaId: id,
      episodeId,
      ...epMeta,
      position: initialPos,
      duration: totalDur,
      percentage: initialPct,
      provider: currentStream?.provider || preferredProviderRef.current || undefined,
      lastWatched: new Date().toISOString(),
      completed: false,
    });
  }, [media, id, episodeId, streamMatchesEpisode, estimatedRuntimeSeconds]);

  // Continuous fast sync while active episode stream is playing (every 2s)
  useEffect(() => {
    if (!media || !streamMatchesEpisode) return;
    const interval = setInterval(() => {
      const now = Date.now();
      // Avoid overriding when iframe/video emitted a live timeupdate recently
      if (now - lastLiveReportRef.current < 3500) {
        lastTickWallTimeRef.current = now;
        return;
      }

      const prevTick = lastTickWallTimeRef.current || now;
      const elapsedSec = Math.max(1, Math.min(10, Math.round((now - prevTick) / 1000)));
      lastTickWallTimeRef.current = now;

      // If prompt is pending (user hasn't clicked Resume or ×), track playback from 0:00
      // without overwriting saved resume point until they watch >= 15s for real.
      if (resumeDecisionRef.current === "pending" && startAt > 0) {
        pendingPlaybackPosRef.current += elapsedSec;
        if (pendingPlaybackPosRef.current < 15) {
          return;
        }
        latestPositionRef.current = pendingPlaybackPosRef.current;
      } else {
        const current = getProgress(id, episodeId);
        const basePos =
          resumeDecisionRef.current === "resumed"
            ? Math.max(latestPositionRef.current, current?.position ?? 0, startAt)
            : Math.max(latestPositionRef.current, current?.position ?? 0);
        latestPositionRef.current = basePos + elapsedSec;
      }

      const newPos = Math.floor(latestPositionRef.current);
      const current = getProgress(id, episodeId);
      const totalDur = current?.duration || estimatedRuntimeSeconds;
      const newPct = Math.min(Math.max(Math.round((newPos / totalDur) * 100), 1), 90);

      recordProgress(media, {
        mediaId: id,
        episodeId,
        ...epMeta,
        position: newPos,
        duration: totalDur,
        percentage: newPct,
        provider: currentStream?.provider || preferredProviderRef.current || undefined,
        lastWatched: new Date().toISOString(),
        completed: false,
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [media, id, episodeId, startAt, streamMatchesEpisode, estimatedRuntimeSeconds]);

  const flushCurrentProgress = () => {
    if (!media || !streamMatchesEpisode) return;
    const now = Date.now();
    const prevTick = lastTickWallTimeRef.current || now;
    const extraSec =
      now - lastLiveReportRef.current >= 3500
        ? Math.max(0, Math.min(60, Math.floor((now - prevTick) / 1000)))
        : 0;
    lastTickWallTimeRef.current = now;

    if (resumeDecisionRef.current === "pending" && startAt > 0) {
      pendingPlaybackPosRef.current += extraSec;
      // Preserve saved checkpoint on brief bounce (< 15s); otherwise save new watched point!
      if (pendingPlaybackPosRef.current < 15) {
        return;
      }
      latestPositionRef.current = pendingPlaybackPosRef.current;
    } else {
      const current = getProgress(id, episodeId);
      const basePos =
        resumeDecisionRef.current === "resumed"
          ? Math.max(latestPositionRef.current, current?.position ?? 0, startAt)
          : Math.max(latestPositionRef.current, current?.position ?? 0);
      latestPositionRef.current = basePos + extraSec;
    }

    const finalPos = Math.floor(latestPositionRef.current);
    const current = getProgress(id, episodeId);
    const totalDur = current?.duration || estimatedRuntimeSeconds;
    const pct = Math.min(Math.max(Math.round((finalPos / totalDur) * 100), 1), 90);
    recordProgress(media, {
      mediaId: id,
      episodeId,
      ...epMeta,
      position: finalPos,
      duration: totalDur,
      percentage: pct,
      provider: currentStream?.provider || preferredProviderRef.current || undefined,
      lastWatched: new Date().toISOString(),
      completed: pct >= 90,
    });
  };

  // Flush progress on browser back, tab hide, unmount, or close so Continue Watching updates instantly
  const flushRef = useRef(flushCurrentProgress);
  useEffect(() => {
    flushRef.current = flushCurrentProgress;
  });

  useEffect(() => {
    const handlePageHide = () => flushRef.current();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushRef.current();
      }
    };
    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      flushRef.current();
    };
  }, []);

  const handleTimeUpdate = (currentTime: number, duration: number, progressPct?: number) => {
    if (duration <= 0 || !media || !streamMatchesEpisode) return;
    const sec = Math.floor(currentTime);
    lastLiveReportRef.current = Date.now();
    lastTickWallTimeRef.current = Date.now();

    if (resumeDecisionRef.current === "pending" && startAt > 0) {
      pendingPlaybackPosRef.current = sec;
      if (sec < 15) return;
    } else if (
      resumeDecisionRef.current === "resumed" &&
      startAt > 15 &&
      !postResumeSeekConfirmedRef.current
    ) {
      if (sec >= 10 || sec >= startAt - 10) {
        postResumeSeekConfirmedRef.current = true;
      } else if (Date.now() - resumedWallTimeRef.current < 12000) {
        // Ignore transient 0..9s ticks while embed is finishing seek to startAt
        return;
      } else {
        postResumeSeekConfirmedRef.current = true;
      }
    }

    latestPositionRef.current = sec;
    const percentage = progressPct !== undefined ? progressPct : Math.round((currentTime / duration) * 100);
    recordProgress(media, {
      mediaId: id,
      episodeId,
      ...epMeta,
      position: sec,
      duration: Math.floor(duration),
      percentage,
      provider: currentStream?.provider || preferredProviderRef.current || undefined,
      lastWatched: new Date().toISOString(),
      completed: percentage >= 90,
    });
  };

  const handleTimeUpdateRef = useRef(handleTimeUpdate);
  useEffect(() => {
    handleTimeUpdateRef.current = handleTimeUpdate;
  });
  const stableOnTimeUpdate = useCallback((currentTime: number, duration: number, progressPct?: number) => {
    handleTimeUpdateRef.current(currentTime, duration, progressPct);
  }, []);

  const handleResumeAccept = () => {
    const targetPos = Math.max(0, Math.floor(startAt));
    resumedWallTimeRef.current = Date.now();
    postResumeSeekConfirmedRef.current = false;
    latestPositionRef.current = targetPos;
    lastTickWallTimeRef.current = Date.now();
    lastLiveReportRef.current = 0;
    resumeDecisionRef.current = "resumed";
    setResumeState({
      decision: "resumed",
      anchorPoint: targetPos,
    });
    if (media && streamMatchesEpisode) {
      const existing = getProgress(id, episodeId);
      const totalDur = existing?.duration || estimatedRuntimeSeconds;
      const pct =
        targetPos > 0
          ? Math.min(Math.max(Math.round((targetPos / totalDur) * 100), 1), 90)
          : 1;
      recordProgress(media, {
        mediaId: id,
        episodeId,
        ...epMeta,
        position: targetPos,
        duration: totalDur,
        percentage: pct,
        provider: currentStream?.provider || preferredProviderRef.current || undefined,
        lastWatched: new Date().toISOString(),
        completed: false,
      });
    }
  };

  const handleResumeDismiss = () => {
    if (resumeDecisionRef.current === "pending") {
      const resumedFromStart = Math.max(0, Math.floor(pendingPlaybackPosRef.current));
      latestPositionRef.current = resumedFromStart;
      lastTickWallTimeRef.current = Date.now();
      lastLiveReportRef.current = 0;
      resumeDecisionRef.current = "dismissed";
      setResumeState({
        decision: "dismissed",
        anchorPoint: 0,
      });
      if (media && streamMatchesEpisode) {
        const existing = getProgress(id, episodeId);
        const totalDur = existing?.duration || estimatedRuntimeSeconds;
        const pct =
          resumedFromStart > 0
            ? Math.min(Math.max(Math.round((resumedFromStart / totalDur) * 100), 1), 90)
            : 1;
        recordProgress(media, {
          mediaId: id,
          episodeId,
          ...epMeta,
          position: resumedFromStart,
          duration: totalDur,
          percentage: pct,
          provider: currentStream?.provider || preferredProviderRef.current || undefined,
          lastWatched: new Date().toISOString(),
          completed: false,
        });
      }
    }
  };

  const handleStartOver = () => {
    latestPositionRef.current = 0;
    pendingPlaybackPosRef.current = 0;
    lastTickWallTimeRef.current = Date.now();
    lastLiveReportRef.current = 0;
    resumeDecisionRef.current = "dismissed";
    setResumeState({
      decision: "dismissed",
      anchorPoint: 0,
    });
    if (media) {
      const totalDur = estimatedRuntimeSeconds;
      recordProgress(media, {
        mediaId: id,
        episodeId,
        ...epMeta,
        position: 0,
        duration: totalDur,
        percentage: 1,
        provider: currentStream?.provider || preferredProviderRef.current || undefined,
        lastWatched: new Date().toISOString(),
        completed: false,
      });
    }
    const currentServer = currentStream?.provider || preferredProviderRef.current;
    const params = new URLSearchParams();
    if (episodeId) params.set("episode", episodeId);
    if (currentServer) params.set("server", currentServer);
    params.set("t", "0");
    router.replace(`/watch/${id}?${params.toString()}`);
  };

  // Handlers for in-player episode switching with server preservation
  const handleNextEpisode = () => {
    flushCurrentProgress();
    const currentServer = currentStream?.provider || preferredProviderRef.current;
    const serverQuery = currentServer ? `&server=${encodeURIComponent(currentServer)}` : "";

    if (nextEpisode) {
      router.replace(`/watch/${id}?episode=${encodeURIComponent(nextEpisode.id)}${serverQuery}&t=0`);
    } else if (media?.seasons) {
      const nextSeason = media.seasons.find((s) => s.seasonNumber === (parsedEp.season || 1) + 1);
      if (nextSeason) {
        const nextEpId = nextSeason.episodes?.[0]?.id || `${id}-s${nextSeason.seasonNumber}e1`;
        onSelectSeason(nextSeason.seasonNumber);
        router.replace(`/watch/${id}?episode=${encodeURIComponent(nextEpId)}${serverQuery}&t=0`);
      }
    }
  };

  const handleSelectEpisode = (ep: Episode) => {
    flushCurrentProgress();
    const currentServer = currentStream?.provider || preferredProviderRef.current;
    const serverQuery = currentServer ? `&server=${encodeURIComponent(currentServer)}` : "";
    router.replace(`/watch/${id}?episode=${encodeURIComponent(ep.id)}${serverQuery}&t=0`);
  };

  // User manually selects a server / stream from the source menu
  const handleSelectStream = (stream: Stream) => {
    setPreferredProvider(stream.provider);
    preferredProviderRef.current = stream.provider;
    setCurrentStream(stream);
    saveExplicitProvider(id, stream.provider);

    let preservedPos = 0;
    if (resumeDecisionRef.current === "pending" && startAt > 0) {
      preservedPos =
        pendingPlaybackPosRef.current >= 15
          ? Math.floor(pendingPlaybackPosRef.current)
          : Math.floor(startAt);
    } else {
      preservedPos = Math.max(0, Math.floor(latestPositionRef.current || startAt || 0));
    }

    if (preservedPos > 0) {
      setResumeState({
        decision: resumeDecisionRef.current === "dismissed" ? "resumed" : resumeDecisionRef.current,
        anchorPoint: preservedPos,
      });
    }

    if (media && streamMatchesEpisode) {
      const existing = getProgress(id, episodeId);
      const totalDur = existing?.duration || estimatedRuntimeSeconds;
      const pct =
        preservedPos > 0
          ? Math.min(Math.max(Math.round((preservedPos / totalDur) * 100), 1), 90)
          : 1;
      recordProgress(media, {
        mediaId: id,
        episodeId,
        ...epMeta,
        position: preservedPos,
        duration: totalDur,
        percentage: pct,
        provider: stream.provider,
        lastWatched: new Date().toISOString(),
        completed: false,
      });
    }

    const params = new URLSearchParams();
    if (episodeId) params.set("episode", episodeId);
    params.set("server", stream.provider);
    params.set("t", String(preservedPos));
    router.replace(`/watch/${id}?${params.toString()}`);
  };

  const handleBack = () => {
    flushCurrentProgress();
    router.back();
  };

  // Build player subtitle
  let subtitle = media?.genres.map((g) => g.name).join(", ");
  if (episodeId && media?.type !== MediaType.MOVIE) {
    const sNum = activeEpisode?.seasonNumber || parsedEp.season;
    const eNum = activeEpisode?.episodeNumber || parsedEp.episode;
    const epTitle = activeEpisode?.title ? ` - ${activeEpisode.title}` : "";
    subtitle = `Season ${sNum} Episode ${eNum}${epTitle}`;
  }

  return (
    <VideoPlayer
      stream={streamMatchesEpisode ? currentStream : null}
      isLoadingStream={isStreamPending}
      availableStreams={availableStreams}
      onSelectStream={handleSelectStream}
      title={media?.title ?? "Playing Media"}
      subtitle={subtitle}
      startAt={startAt}
      onResumeAccept={handleResumeAccept}
      onResumeDismiss={handleResumeDismiss}
      onStartOver={handleStartOver}
      onTimeUpdate={stableOnTimeUpdate}
      onBack={handleBack}
      autoPlay
      episodes={media?.type !== MediaType.MOVIE ? seasonEpisodes : []}
      currentEpisodeId={episodeId}
      currentSeasonNumber={parsedEp.season}
      currentEpisodeNumber={parsedEp.episode}
      onSelectEpisode={handleSelectEpisode}
      onNextEpisode={handleNextEpisode}
      hasNextEpisode={hasNextEpisode}
      nextEpisodeLabel={nextEpisodeLabel}
      seasons={media?.type !== MediaType.MOVIE ? media?.seasons : undefined}
      activeSeason={activeSeason}
      onSelectSeason={onSelectSeason}
      episodesLoading={episodesLoading}
    />
  );
}
