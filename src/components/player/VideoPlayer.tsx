"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize,
  PictureInPicture2, SkipForward, SkipBack,
  Subtitles, Loader2, ListVideo, X,
  Server, ChevronDown, Check, ChevronLeft, RotateCcw,
  SlidersHorizontal, Volume2 as AudioIcon, Zap,
} from "lucide-react";
import { cn, formatRuntime } from "@/lib/utils";
import { usePlayerStore } from "@/stores/playerStore";
import { useKeyboard } from "@/hooks/useKeyboard";
import { StreamType, type Stream, type Episode, type Season } from "@/providers/core/types";

interface VideoPlayerProps {
  stream: Stream | null;
  isLoadingStream?: boolean;
  availableStreams?: Stream[];
  onSelectStream?: (stream: Stream) => void;
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  onResumeAccept?: () => void;
  onResumeDismiss?: () => void;
  onStartOver?: () => void;
  onTimeUpdate?: (currentTime: number, duration: number, progressPct?: number) => void;
  startAt?: number;
  autoPlay?: boolean;
  // Episode navigation props
  episodes?: Episode[];
  currentEpisodeId?: string;
  currentSeasonNumber?: number;
  currentEpisodeNumber?: number;
  onSelectEpisode?: (episode: Episode) => void;
  onNextEpisode?: () => void;
  hasNextEpisode?: boolean;
  nextEpisodeLabel?: string;
  seasons?: Season[];
  activeSeason?: number;
  onSelectSeason?: (seasonNumber: number) => void;
  episodesLoading?: boolean;
}

function buildResumedEmbedUrl(
  rawUrl: string,
  provider: string,
  startSeconds: number
): string {
  try {
    const parsed = new URL(rawUrl);
    const sec = Math.max(0, Math.floor(startSeconds));
    const prov = provider.toLowerCase();

    if (sec <= 0) {
      parsed.searchParams.delete("progress");
      parsed.searchParams.delete("startAt");
      parsed.searchParams.delete("t");
      parsed.searchParams.delete("time");
      parsed.searchParams.delete("startTime");
      parsed.searchParams.delete("start");
      parsed.searchParams.delete("continueprompt");
      if (prov === "vidlink") {
        parsed.searchParams.delete("player");
      }
      return parsed.toString();
    }

    if (prov === "vidy") {
      // Vidy's player tears down & recreates Hls.js when quality levels parse on MANIFEST_PARSED;
      // with autoplay=true, that destroy() races the initial loadedData -> currentTime=progress seek
      // and leaves Vidy stuck in onWaiting buffering. Setting autoplay=false lets levels settle first.
      parsed.searchParams.set("progress", String(sec));
      parsed.searchParams.set("autoplay", "false");
    } else if (prov === "videasy" || prov === "vidking") {
      parsed.searchParams.set("progress", String(sec));
    } else if (prov === "vidlink") {
      // VidLink's default Vidstack player assigns currentTime before HLS loads and checks > 1s;
      // its JWPlayer mode waits for `ready` before calling `.seek(startAt)`.
      parsed.searchParams.set("player", "jw");
      parsed.searchParams.set("startAt", String(Math.max(2, sec)));
      parsed.searchParams.delete("t");
      parsed.searchParams.delete("progress");
      parsed.searchParams.delete("time");
    } else if (prov === "vidrift" || prov === "atlantic") {
      // VidRift ignores URL time params and resumes via postMessage (`vidrift:resume`).
      // Atlantic only supports ?lang= in URL; keep both URLs clean.
      return rawUrl;
    } else if (prov === "cinesrc") {
      // CineSrc ignores initial t/time unless continueprompt=false disables its internal prompt.
      parsed.searchParams.set("t", String(sec));
      parsed.searchParams.set("continueprompt", "false");
    } else if (prov === "autoembed") {
      // SmashyStream reads `startTime` in seconds.
      parsed.searchParams.set("startTime", String(sec));
    } else if (
      prov === "vidfast" ||
      prov === "vidbolt" ||
      prov === "vidora" ||
      prov === "vidup" ||
      prov === "vidqueen" ||
      prov === "vidgold" ||
      prov === "vidmario" ||
      prov === "cinezo" ||
      prov === "vidly" ||
      prov === "vidcore"
    ) {
      parsed.searchParams.set("startAt", String(sec));
    } else {
      parsed.searchParams.set("startAt", String(sec));
      parsed.searchParams.set("t", String(sec));
      parsed.searchParams.set("progress", String(sec));
      parsed.searchParams.set("time", String(sec));
      parsed.searchParams.set("startTime", String(sec));
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function sendEmbedResumeMessage(
  iframe: HTMLIFrameElement | null,
  provider: string,
  seconds: number
) {
  const win = iframe?.contentWindow;
  const sec = Math.max(0, Math.floor(seconds));
  if (!win || sec <= 0) return;

  const prov = provider.toLowerCase();
  try {
    if (prov === "vidrift") {
      win.postMessage({ type: "vidrift:resume", currentTime: sec }, "*");
    } else if (prov === "cinesrc") {
      win.postMessage({ type: "cinesrc:command", command: "seek", args: [sec] }, "*");
    } else if (prov === "vidfast" || prov === "vidup") {
      win.postMessage({ command: "seek", time: sec }, "*");
    } else if (
      prov === "vidbolt" ||
      prov === "vidqueen" ||
      prov === "vidgold" ||
      prov === "vidmario" ||
      prov === "cinezo" ||
      prov === "vidcine" ||
      prov === "zxcstream" ||
      prov === "vidcore" ||
      prov === "vidly" ||
      prov === "xxiku"
    ) {
      win.postMessage({ type: "seek", time: sec }, "*");
    } else if (prov === "vidking") {
      win.postMessage({ method: "seek", value: sec }, "*");
    }
  } catch {
    // Ignore cross-origin postMessage restrictions
  }
}

export function VideoPlayer({
  stream,
  isLoadingStream = false,
  availableStreams = [],
  onSelectStream,
  title,
  subtitle,
  onBack,
  onResumeAccept,
  onResumeDismiss,
  onStartOver,
  onTimeUpdate,
  startAt = 0,
  autoPlay = true,
  episodes = [],
  currentEpisodeId,
  currentSeasonNumber,
  currentEpisodeNumber,
  onSelectEpisode,
  onNextEpisode,
  hasNextEpisode = false,
  nextEpisodeLabel,
  seasons = [],
  activeSeason,
  onSelectSeason,
  episodesLoading = false,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsTimerRef = useRef<NodeJS.Timeout | null>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const sourceMenuRef = useRef<HTMLDivElement>(null);
  const resumeTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const hlsRef = useRef<import("hls.js").default | null>(null);
  const onTimeUpdateRef = useRef(onTimeUpdate);
  const effectiveResumeSecondsRef = useRef(0);
  const lastIframeAdvanceAtRef = useRef<number>(0);
  const lastIframeTimeRef = useRef<number>(-1);
  const iframeHasReportedRef = useRef<boolean>(false);

  const {
    isPlaying, currentTime, duration, volume, isMuted,
    isFullscreen, isBuffering, controlsVisible,
    setPlaying, setCurrentTime, setDuration, setVolume,
    toggleMute, setFullscreen, setBuffering, setControlsVisible,
  } = usePlayerStore();

  const [showVolume, setShowVolume] = useState(false);
  const [showSourceMenu, setShowSourceMenu] = useState(false);
  const [showEpisodesDrawer, setShowEpisodesDrawer] = useState(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverX, setHoverX] = useState(0);
  const [dismissedResumeKey, setDismissedResumeKey] = useState<string>("");
  const [activatedStreamResumeKey, setActivatedStreamResumeKey] = useState<string>("");
  const [restartNonce, setRestartNonce] = useState(0);
  const [resumeNonce, setResumeNonce] = useState(0);
  const [qualityLevels, setQualityLevels] = useState<
    { index: number; label: string; height: number; bitrate: number }[]
  >([]);
  const [selectedQuality, setSelectedQuality] = useState<number>(-1);
  const [audioTracks, setAudioTracks] = useState<{ id: number; name: string }[]>([]);
  const [selectedAudio, setSelectedAudio] = useState<number>(0);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [showAudioMenu, setShowAudioMenu] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [stallSuggestedStreamId, setStallSuggestedStreamId] = useState<string>("");
  const [dismissedStallStreamId, setDismissedStallStreamId] = useState<string>("");

  useEffect(() => {
    onTimeUpdateRef.current = onTimeUpdate;
  });

  const resumeKey = startAt > 0 ? currentEpisodeId || "movie" : "";
  const showResumeBanner = Boolean(resumeKey && dismissedResumeKey !== resumeKey);
  const currentStreamResumeKey =
    stream && startAt > 0
      ? `${currentEpisodeId || "movie"}::${stream.id}::${Math.floor(startAt)}`
      : "";
  const isResumeActivatedForStream = Boolean(
    currentStreamResumeKey && activatedStreamResumeKey === currentStreamResumeKey
  );
  const effectiveResumeSeconds = isResumeActivatedForStream ? startAt : 0;
  useEffect(() => {
    effectiveResumeSecondsRef.current = effectiveResumeSeconds;
  }, [effectiveResumeSeconds]);

  const nextFallbackStream =
    stream && availableStreams.length > 1
      ? availableStreams.find(
          (s) => s.id !== stream.id && s.healthStatus !== "down"
        ) || availableStreams.find((s) => s.id !== stream.id) || null
      : null;

  useEffect(() => {
    lastIframeTimeRef.current = -1;
    lastIframeAdvanceAtRef.current = 0;
    iframeHasReportedRef.current = false;
  }, [stream?.id, currentEpisodeId]);

  useEffect(() => {
    if (!showSourceMenu) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (sourceMenuRef.current && !sourceMenuRef.current.contains(e.target as Node)) {
        setShowSourceMenu(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowSourceMenu(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showSourceMenu]);

  const isExternalEmbed = stream?.type === StreamType.EXTERNAL || Boolean(stream && !stream.isHls);
  const effectiveEmbedUrl =
    stream && isExternalEmbed
      ? buildResumedEmbedUrl(stream.url, stream.provider, effectiveResumeSeconds)
      : stream?.url || "";

  const mountedAtRef = useRef<number>(Date.now());
  useEffect(() => {
    mountedAtRef.current = Date.now();
    return () => {
      resumeTimersRef.current.forEach((t) => clearTimeout(t));
      resumeTimersRef.current = [];
    };
  }, [effectiveEmbedUrl, currentEpisodeId, restartNonce, resumeNonce]);

  // ---- PostMessage listener for iframe progress tracking & ready seek hooks ----
  useEffect(() => {
    if (!isExternalEmbed) return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (data && typeof data === "object") {
          if (data.type === "cinesrc:ready" && effectiveResumeSeconds > 0 && stream) {
            sendEmbedResumeMessage(iframeRef.current, stream.provider, effectiveResumeSeconds);
          }

          let cur: number | undefined;
          let dur: number | undefined;
          let prog: number | undefined;

          // 1. Vidking / VidLink / VidQueen / VidFast / VidBolt / Vidora / VidUp PLAYER_EVENT
          if (data.type === "PLAYER_EVENT" && data.data) {
            cur = data.data.currentTime;
            dur = data.data.duration;
            prog = data.data.progress;
          }
          // 2. CineSrc / VidRift live progress events
          else if (
            (data.type === "cinesrc:timeupdate" ||
              data.type === "cinesrc:seeking" ||
              data.type === "vidrift:progress") &&
            data.currentTime !== undefined
          ) {
            cur = data.currentTime;
            dur = data.duration;
          }
          // 3. Videasy / Vidy event: { timestamp: 120, duration: 7200, progress: 1.6 }
          else if (data.timestamp !== undefined && data.duration !== undefined) {
            cur = data.timestamp;
            dur = data.duration;
            prog = data.progress;
          }
          // 4. VidSrc.su MEDIA_DATA event: { type: "MEDIA_DATA", data: { progress: { watched, duration } } }
          else if (
            data.type === "MEDIA_DATA" &&
            data.data?.progress?.watched !== undefined &&
            data.data?.progress?.duration !== undefined
          ) {
            cur = data.data.progress.watched;
            dur = data.data.progress.duration;
          }

          if (typeof cur === "number" && typeof dur === "number" && dur > 0) {
            // Ignore initial 0-second ticks during the first 4.5s while embed seeks to effectiveResumeSeconds
            if (effectiveResumeSeconds > 10 && cur < 5 && Date.now() - mountedAtRef.current < 4500) {
              return;
            }
            if (Math.abs(cur - lastIframeTimeRef.current) >= 0.4) {
              lastIframeTimeRef.current = cur;
              lastIframeAdvanceAtRef.current = Date.now();
              setStallSuggestedStreamId((prev) => (prev === stream?.id ? "" : prev));
            }
            iframeHasReportedRef.current = true;
            setCurrentTime(cur);
            setDuration(dur);
            onTimeUpdateRef.current?.(cur, dur, prog);
          }
        }
      } catch {
        // Ignore non-JSON messages from browser extensions
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [isExternalEmbed, effectiveResumeSeconds, stream, setCurrentTime, setDuration]);

  // ---- Detect stalled playback (both native video and reporting embeds) ----
  useEffect(() => {
    if (!stream || !nextFallbackStream) return;

    if (!isExternalEmbed) {
      if (!isBuffering) return;
      const autoDropTimer = setTimeout(() => {
        const hls = hlsRef.current;
        if (hls && hls.autoLevelEnabled && hls.currentLevel > 0) {
          const targetIdx = hls.levels.reduce(
            (minIdx, lvl, i, arr) => (lvl.height < arr[minIdx].height ? i : minIdx),
            0
          );
          hls.nextAutoLevel = targetIdx;
        }
      }, 5_000);

      const suggestTimer = setTimeout(() => {
        setStallSuggestedStreamId(stream.id);
      }, 9_000);

      return () => {
        clearTimeout(autoDropTimer);
        clearTimeout(suggestTimer);
      };
    }

    const embedCheck = setInterval(() => {
      if (!iframeHasReportedRef.current || lastIframeAdvanceAtRef.current <= 0) return;
      if (Date.now() - lastIframeAdvanceAtRef.current >= 11_000) {
        setStallSuggestedStreamId(stream.id);
      }
    }, 3_000);

    return () => clearInterval(embedCheck);
  }, [stream, nextFallbackStream, isExternalEmbed, isBuffering]);

  // ---- HLS setup for direct video ----
  useEffect(() => {
    if (isExternalEmbed) return;
    const video = videoRef.current;
    if (!video || !stream) return;

    let cancelled = false;
    let hls: import("hls.js").default | null = null;

    const seekOnReady = () => {
      const target = effectiveResumeSecondsRef.current;
      if (target > 0 && isFinite(video.duration) && target < video.duration - 2) {
        video.currentTime = target;
      }
    };

    const initPlayer = async () => {
      if (stream.isHls) {
        if (video.canPlayType("application/vnd.apple.mpegurl")) {
          setQualityLevels([]);
          setSelectedQuality(-1);
          setAudioTracks([]);
          video.src = stream.url;
          video.addEventListener("loadedmetadata", seekOnReady, { once: true });
        } else {
          const Hls = (await import("hls.js")).default;
          if (cancelled) return;
          setQualityLevels([]);
          setSelectedQuality(-1);
          setAudioTracks([]);
          setSelectedAudio(0);
          if (Hls.isSupported()) {
            hls = new Hls({
              enableWorker: true,
              lowLatencyMode: false,
              backBufferLength: 30,
              maxBufferLength: 120,
              maxMaxBufferLength: 240,
              maxBufferSize: 120 * 1024 * 1024,
              maxBufferHole: 0.5,
              highBufferWatchdogPeriod: 2,
              startLevel: -1,
              startFragPrefetch: true,
              testBandwidth: true,
              abrMaxWithRealBitrate: true,
              abrEwmaDefaultEstimate: 650_000,
              fragLoadingMaxRetry: 8,
              fragLoadingTimeOut: 20_000,
              manifestLoadingMaxRetry: 6,
              levelLoadingMaxRetry: 6,
              fragLoadingRetryDelay: 500,
              manifestLoadingRetryDelay: 500,
              levelLoadingRetryDelay: 500,
              nudgeMaxRetry: 8,
              progressive: true,
            });
            let networkErrorRetries = 0;
            hlsRef.current = hls;
            hls.loadSource(stream.url);
            hls.attachMedia(video);

            hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
              if (cancelled || !hls) return;
              networkErrorRetries = 0;
              const levels = data.levels
                .map((lvl, index) => ({
                  index,
                  height: lvl.height || 0,
                  bitrate: lvl.bitrate || 0,
                  label: lvl.height ? `${lvl.height}p` : `${Math.round((lvl.bitrate || 0) / 1000)}k`,
                }))
                .sort((a, b) => b.height - a.height || b.bitrate - a.bitrate);
              setQualityLevels(levels);
              if (hls.audioTracks && hls.audioTracks.length > 0) {
                setAudioTracks(
                  hls.audioTracks.map((t, idx) => ({
                    id: t.id ?? idx,
                    name: t.name || t.lang || `Audio ${idx + 1}`,
                  }))
                );
                setSelectedAudio(hls.audioTrack);
              }
              video.addEventListener("loadedmetadata", seekOnReady, { once: true });
              if (autoPlay) {
                video.play().catch(() => {});
              }
            });

            hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_e, data) => {
              if (cancelled || !hls) return;
              setAudioTracks(
                data.audioTracks.map((t, idx) => ({
                  id: t.id ?? idx,
                  name: t.name || t.lang || `Audio ${idx + 1}`,
                }))
              );
              setSelectedAudio(hls.audioTrack);
            });

            hls.on(Hls.Events.ERROR, (_event, data) => {
              if (!hls || !data.fatal) return;
              switch (data.type) {
                case Hls.ErrorTypes.NETWORK_ERROR:
                  if (networkErrorRetries < 2) {
                    networkErrorRetries += 1;
                    hls.startLoad();
                  } else {
                    setBuffering(false);
                    setStallSuggestedStreamId(stream.id);
                    hls.destroy();
                  }
                  break;
                case Hls.ErrorTypes.MEDIA_ERROR:
                  hls.recoverMediaError();
                  break;
                default:
                  setBuffering(false);
                  setStallSuggestedStreamId(stream.id);
                  hls.destroy();
                  break;
              }
            });
          }
        }
      } else {
        video.src = stream.url;
        video.addEventListener("loadedmetadata", seekOnReady, { once: true });
      }

      if (effectiveResumeSecondsRef.current <= 0) {
        video.currentTime = 0;
      }

      if (autoPlay) {
        video.play().catch(() => {});
      }
    };

    initPlayer();

    return () => {
      cancelled = true;
      hlsRef.current = null;
      hls?.destroy();
    };
  }, [stream, autoPlay, isExternalEmbed, setBuffering]);

  // ---- Video event handlers ----
  useEffect(() => {
    if (isExternalEmbed) return;
    const video = videoRef.current;
    if (!video) return;

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onTime = () => {
      setBuffering(false);
      setStallSuggestedStreamId((prev) => (prev === stream?.id ? "" : prev));
      setCurrentTime(video.currentTime);
      onTimeUpdateRef.current?.(video.currentTime, video.duration);
    };
    const onDur = () => setDuration(video.duration);
    const onWaiting = () => setBuffering(true);
    const onPlaying = () => {
      setBuffering(false);
      setStallSuggestedStreamId((prev) => (prev === stream?.id ? "" : prev));
    };
    const onCanPlay = () => setBuffering(false);

    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("timeupdate", onTime);
    video.addEventListener("durationchange", onDur);
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("canplay", onCanPlay);

    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("durationchange", onDur);
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("canplay", onCanPlay);
    };
  }, [setPlaying, setCurrentTime, setDuration, setBuffering, isExternalEmbed, stream?.id]);

  // ---- Controls visibility timer ----
  const showControls = useCallback(() => {
    setControlsVisible(true);
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = setTimeout(() => {
      if (isPlaying) setControlsVisible(false);
    }, 3500);
  }, [isPlaying, setControlsVisible]);

  // ---- Playback controls ----
  const togglePlay = useCallback(() => {
    if (isExternalEmbed) return;
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isExternalEmbed]);

  const seek = useCallback((seconds: number) => {
    if (isExternalEmbed) return;
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(video.duration || 0, video.currentTime + seconds));
  }, [isExternalEmbed]);

  const handleVolumeChange = useCallback((newVolume: number) => {
    if (isExternalEmbed) return;
    const video = videoRef.current;
    if (!video) return;
    video.volume = newVolume;
    video.muted = newVolume === 0;
    setVolume(newVolume);
  }, [setVolume, isExternalEmbed]);

  const handleToggleMute = useCallback(() => {
    if (isExternalEmbed) return;
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    toggleMute();
  }, [toggleMute, isExternalEmbed]);

  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current || document.documentElement;
    if (!container) return;

    try {
      const doc = document as any;
      const isCurrentlyFS = Boolean(
        doc.fullscreenElement ||
        doc.webkitFullscreenElement ||
        doc.mozFullScreenElement ||
        doc.msFullscreenElement
      );

      if (isCurrentlyFS) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        } else if (doc.mozCancelFullScreen) {
          await doc.mozCancelFullScreen();
        } else if (doc.msExitFullscreen) {
          await doc.msExitFullscreen();
        }
        setFullscreen(false);
      } else {
        const el = container as any;
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        } else if (el.mozRequestFullScreen) {
          await el.mozRequestFullScreen();
        } else if (el.msRequestFullscreen) {
          await el.msRequestFullscreen();
        }
        setFullscreen(true);
      }
    } catch (err) {
      console.warn("Fullscreen toggle error:", err);
    }
  }, [setFullscreen]);

  // Sync fullscreen state with browser changes
  useEffect(() => {
    const handleFSChange = () => {
      const isFS = Boolean(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      setFullscreen(isFS);
    };

    document.addEventListener("fullscreenchange", handleFSChange);
    document.addEventListener("webkitfullscreenchange", handleFSChange);
    document.addEventListener("mozfullscreenchange", handleFSChange);
    document.addEventListener("MSFullscreenChange", handleFSChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFSChange);
      document.removeEventListener("webkitfullscreenchange", handleFSChange);
      document.removeEventListener("mozfullscreenchange", handleFSChange);
      document.removeEventListener("MSFullscreenChange", handleFSChange);
    };
  }, [setFullscreen]);

  const handleProgressClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (isExternalEmbed) return;
    const video = videoRef.current;
    const bar = progressRef.current;
    if (!video || !bar) return;
    const rect = bar.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    video.currentTime = pct * video.duration;
  }, [isExternalEmbed]);

  const handleProgressHover = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (isExternalEmbed) return;
    const bar = progressRef.current;
    const video = videoRef.current;
    if (!bar || !video) return;
    const rect = bar.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    setHoverTime(pct * video.duration);
    setHoverX(e.clientX - rect.left);
  }, [isExternalEmbed]);

  const formatTime = (seconds: number) => {
    if (!isFinite(seconds)) return "0:00";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  // ---- Keyboard shortcuts ----
  useKeyboard([
    { key: " ", handler: togglePlay, description: "Play/Pause" },
    { key: "k", handler: togglePlay, description: "Play/Pause" },
    { key: "f", handler: toggleFullscreen, description: "Fullscreen" },
    { key: "m", handler: handleToggleMute, description: "Mute" },
    { key: "ArrowLeft", handler: () => seek(-10), description: "Rewind 10s" },
    { key: "ArrowRight", handler: () => seek(10), description: "Forward 10s" },
    { key: "j", handler: () => seek(-10), description: "Rewind 10s" },
    { key: "l", handler: () => seek(10), description: "Forward 10s" },
    { key: "ArrowUp", handler: () => handleVolumeChange(Math.min(1, volume + 0.1)), description: "Volume Up" },
    { key: "ArrowDown", handler: () => handleVolumeChange(Math.max(0, volume - 0.1)), description: "Volume Down" },
    { key: "n", shift: true, handler: () => { if (hasNextEpisode && onNextEpisode) onNextEpisode(); }, description: "Next Episode" },
    { key: "e", handler: () => { if (episodes.length > 0) setShowEpisodesDrawer((v) => !v); }, description: "Toggle Episodes Drawer" },
    { key: "Escape", handler: () => setShowEpisodesDrawer(false), description: "Close Drawer" },
  ]);

  // Episodes drawer overlay node (Netflix-style clean white aesthetic)
  const episodesDrawerNode = showEpisodesDrawer && episodes.length > 0 && (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => setShowEpisodesDrawer(false)}
    >
      <div
        className="relative w-full max-w-md md:max-w-lg h-full bg-[#121212] border-l border-white/10 flex flex-col shadow-2xl animate-in slide-in-from-right duration-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08] bg-[#111116] flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#2C2C32] border border-white/[0.1] flex items-center justify-center text-[#E2B788]">
              <ListVideo className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm md:text-base font-bold text-white leading-tight">Episodes</h3>
              <p className="text-[11px] text-zinc-400">{episodes.length} episodes in this season</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowEpisodesDrawer(false)}
            className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] flex items-center justify-center text-zinc-300 hover:text-white transition-colors cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Season Selector Tabs */}
        {seasons && seasons.length > 1 && (
          <div className="px-4 py-2.5 border-b border-white/[0.08] bg-[#0D0D12] overflow-x-auto no-scrollbar flex-shrink-0">
            <div className="inline-flex items-center gap-1 bg-[#111116]/90 border border-white/[0.1] px-2 py-1 chamfer-dock">
              {seasons.map((s) => {
                const isSelected = activeSeason === s.seasonNumber;
                return (
                  <button
                    key={s.id || s.seasonNumber}
                    type="button"
                    onClick={() => onSelectSeason?.(s.seasonNumber)}
                    className={cn(
                      "px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer",
                      isSelected
                        ? "bg-[#2C2C32] text-white shadow-sm"
                        : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
                    )}
                  >
                    {s.title || `Season ${s.seasonNumber}`}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Up Next Quick Card */}
        {hasNextEpisode && onNextEpisode && (
          <div className="p-4 border-b border-white/[0.08] bg-white/[0.03] flex-shrink-0">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-[#E2B788] uppercase tracking-wider">Up Next</span>
                <p className="text-xs text-white font-medium truncate mt-0.5">
                  {nextEpisodeLabel || "Next Episode"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onNextEpisode();
                  setShowEpisodesDrawer(false);
                }}
                className="px-3.5 py-2 bg-[#F4F4F5] hover:bg-white text-[#08080B] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all flex-shrink-0 cursor-pointer shadow-[0_0_20px_rgba(244,244,245,0.2)] active:scale-95 chamfer-cta"
              >
                <Play className="w-3.5 h-3.5 fill-[#08080B]" />
                <span>Play Next</span>
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Episodes List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {episodesLoading ? (
            <div className="py-20 flex flex-col items-center justify-center text-center text-white/50">
              <Loader2 className="w-7 h-7 text-white/80 animate-spin mb-3" />
              <p className="text-xs">Loading season episodes...</p>
            </div>
          ) : episodes.length === 0 ? (
            <div className="py-20 text-center text-white/50">
              <p className="text-xs">No episodes found for this season.</p>
            </div>
          ) : (
            episodes.map((ep) => {
              const isPlaying =
                ep.id === currentEpisodeId ||
                (currentSeasonNumber !== undefined &&
                  currentEpisodeNumber !== undefined &&
                  ep.seasonNumber === currentSeasonNumber &&
                  ep.episodeNumber === currentEpisodeNumber);
              const thumb = ep.thumbnail || ep.still;

              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => {
                    onSelectEpisode?.(ep);
                    setShowEpisodesDrawer(false);
                  }}
                  className={cn(
                    "w-full text-left group p-2 rounded-xl transition-all cursor-pointer flex gap-3 items-center border",
                    isPlaying
                      ? "bg-white/10 border-white/30 text-white shadow-sm"
                      : "hover:bg-white/[0.06] border-transparent text-white/75 hover:text-white"
                  )}
                >
                  {/* Thumbnail */}
                  <div className="relative w-24 sm:w-28 aspect-video rounded-lg overflow-hidden bg-[#222222] flex-shrink-0 border border-white/5">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={ep.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = "none";
                        }}
                      />
                    ) : null}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/35 group-hover:bg-black/55 transition-colors">
                      {isPlaying ? (
                        <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-black shadow-md">
                          <Play className="w-3 h-3 fill-black ml-0.5" />
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-black/70 group-hover:bg-white text-white group-hover:text-black flex items-center justify-center transition-colors">
                          <Play className="w-3 h-3 fill-current ml-0.5" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-xs font-bold text-white/90">
                        E{ep.episodeNumber}
                      </span>
                      {isPlaying && (
                        <span className="text-[9px] font-extrabold bg-white text-black px-1.5 py-0.5 rounded uppercase tracking-wider shadow-sm">
                          Now Playing
                        </span>
                      )}
                      {ep.runtime && (
                        <span className="text-[11px] text-white/40 ml-auto flex-shrink-0">
                          {formatRuntime(ep.runtime)}
                        </span>
                      )}
                    </div>
                    <h4
                      className={cn(
                        "text-xs sm:text-sm font-medium truncate",
                        isPlaying ? "text-white font-bold" : "text-white/90 group-hover:text-white transition-colors"
                      )}
                    >
                      {ep.title}
                    </h4>
                    {ep.overview && (
                      <p className="text-[11px] text-white/50 line-clamp-1 mt-0.5">
                        {ep.overview}
                      </p>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );

  const renderTopControlsDock = () => {
    if (!stream) return null;
    const hasEpisodeNav = episodes.length > 0;
    const hasSources = availableStreams.length > 1;

    return (
      <div
        ref={sourceMenuRef}
        className="relative flex items-center gap-2 flex-shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="inline-flex items-center gap-1 bg-[#111116]/90 backdrop-blur-2xl border border-white/[0.12] px-2 py-1 shadow-[0_14px_40px_rgba(0,0,0,0.8)] chamfer-dock">
          {hasEpisodeNav && hasNextEpisode && onNextEpisode && (
            <button
              type="button"
              onClick={onNextEpisode}
              className="px-3.5 py-1.5 bg-[#F4F4F5] hover:bg-white text-[#08080B] text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 shadow-[0_0_20px_rgba(244,244,245,0.2)] active:scale-95 chamfer-cta"
              title={
                nextEpisodeLabel
                  ? `Next: ${nextEpisodeLabel} (Shift+N)`
                  : "Next Episode (Shift+N)"
              }
            >
              <SkipForward className="w-3.5 h-3.5 fill-[#08080B]" />
              <span className="hidden sm:inline">Next Ep</span>
              <span className="sm:hidden">Next</span>
            </button>
          )}

          {hasEpisodeNav && (
            <button
              type="button"
              onClick={() => {
                setShowSourceMenu(false);
                setShowEpisodesDrawer((prev) => !prev);
              }}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5",
                showEpisodesDrawer
                  ? "bg-[#2C2C32] text-white shadow-sm"
                  : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.05]"
              )}
              title="Browse Episodes (E)"
            >
              <ListVideo className="w-3.5 h-3.5 text-current" />
              <span className="hidden sm:inline">Episodes</span>
            </button>
          )}

          {hasSources && (
            <button
              type="button"
              onClick={() => {
                setShowEpisodesDrawer(false);
                setShowSourceMenu((prev) => !prev);
              }}
              aria-expanded={showSourceMenu}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-2",
                showSourceMenu
                  ? "bg-[#2C2C32] text-white shadow-sm"
                  : "text-[#9A9AA6] hover:text-white hover:bg-white/[0.05]"
              )}
              title="Switch playback source"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#E2B788] flex-shrink-0" />
              <Server className="w-3.5 h-3.5 hidden sm:block text-current" />
              <span className="uppercase tracking-wider text-[11px] font-bold text-white">
                {stream.provider}
              </span>
              <ChevronDown
                className={cn(
                  "w-3.5 h-3.5 transition-transform duration-200",
                  showSourceMenu && "rotate-180 text-white"
                )}
              />
            </button>
          )}

          {(hasEpisodeNav || hasSources) && (
            <span aria-hidden="true" className="w-[1px] h-4 bg-white/[0.12] mx-0.5" />
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="w-8 h-8 rounded-lg text-[#9A9AA6] hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer flex items-center justify-center"
            title={isFullscreen ? "Exit Fullscreen (f)" : "Fullscreen (f)"}
            aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? (
              <Minimize className="w-4 h-4" />
            ) : (
              <Maximize className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Modern Elevated Source Selector Popover */}
        {showSourceMenu && hasSources && (
          <div className="absolute right-0 top-full mt-2.5 w-72 max-h-80 overflow-y-auto rounded-xl bg-[#121218]/98 backdrop-blur-2xl border border-white/[0.12] shadow-[0_24px_60px_rgba(0,0,0,0.92)] p-2 z-50">
            <div className="flex items-center justify-between px-2.5 py-1.5 mb-1 border-b border-white/[0.08]">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Playback Sources
              </span>
              <span className="text-[10px] font-mono text-[#E2B788]">
                {availableStreams.length} available
              </span>
            </div>
            <div className="space-y-1">
              {availableStreams.map((s) => {
                const isSelected = s.id === stream.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      onSelectStream?.(s);
                      setShowSourceMenu(false);
                    }}
                    className={cn(
                      "w-full text-left px-3 py-2 rounded-lg text-xs transition-all flex items-center justify-between gap-2 cursor-pointer border",
                      isSelected
                        ? "bg-[#2C2C32] border-white/15 text-white font-semibold shadow-sm"
                        : "border-transparent text-zinc-300 hover:text-white hover:bg-white/[0.06]"
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          "w-4 h-4 rounded-full flex items-center justify-center shrink-0",
                          isSelected
                            ? "bg-[#E2B788]/20 text-[#E2B788]"
                            : "bg-white/[0.06] text-transparent"
                        )}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                      <span className="truncate">{s.title}</span>
                      {s.isHls && (
                        <span className="text-[9px] font-mono uppercase px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-300 shrink-0">
                          ABR
                        </span>
                      )}
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {s.healthStatus && (
                        <span
                          className={cn(
                            "text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded flex items-center gap-1",
                            s.healthStatus === "fast"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : s.healthStatus === "moderate"
                                ? "bg-sky-500/15 text-sky-300"
                                : s.healthStatus === "slow"
                                  ? "bg-amber-500/15 text-amber-300"
                                  : "bg-red-500/15 text-red-300"
                          )}
                          title={
                            s.latencyMs !== undefined
                              ? `Live probe: ${(s.latencyMs / 1000).toFixed(2)}s (${s.healthStatus})`
                              : s.healthStatus
                          }
                        >
                          <span
                            className={cn(
                              "w-1.5 h-1.5 rounded-full",
                              s.healthStatus === "fast"
                                ? "bg-emerald-400"
                                : s.healthStatus === "moderate"
                                  ? "bg-sky-400"
                                  : s.healthStatus === "slow"
                                    ? "bg-amber-400"
                                    : "bg-red-400"
                            )}
                          />
                          {s.healthStatus === "down"
                            ? "Offline"
                            : s.healthStatus === "slow"
                              ? "Slow"
                              : s.latencyMs !== undefined
                                ? `${(s.latencyMs / 1000).toFixed(1)}s`
                                : "Fast"}
                        </span>
                      )}
                      <span
                        className={cn(
                          "text-[10px] px-1.5 py-0.5 rounded uppercase font-mono font-bold",
                          isSelected
                            ? "bg-white/[0.12] text-[#E2B788]"
                            : "bg-white/[0.05] text-zinc-400"
                        )}
                      >
                        {s.provider}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const formatResumeTimestamp = (seconds: number): string => {
    const s = Math.max(0, Math.floor(seconds));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleTriggerResume = () => {
    if (!stream || startAt <= 0) return;
    setActivatedStreamResumeKey(currentStreamResumeKey);
    onResumeAccept?.();

    resumeTimersRef.current.forEach((t) => clearTimeout(t));
    resumeTimersRef.current = [];

    if (!isExternalEmbed && videoRef.current) {
      const vid = videoRef.current;
      const target = startAt;
      if (vid.readyState >= 1) {
        vid.currentTime = target;
        vid.play().catch(() => {});
      } else {
        vid.addEventListener(
          "loadedmetadata",
          () => {
            vid.currentTime = target;
            vid.play().catch(() => {});
          },
          { once: true }
        );
      }
    } else {
      const prov = stream.provider.toLowerCase();
      if (prov === "vidrift") {
        // VidRift seeks smoothly in-place via postMessage without needing an iframe reload
        sendEmbedResumeMessage(iframeRef.current, stream.provider, startAt);
        resumeTimersRef.current.push(
          setTimeout(() => sendEmbedResumeMessage(iframeRef.current, stream.provider, startAt), 250),
          setTimeout(() => sendEmbedResumeMessage(iframeRef.current, stream.provider, startAt), 900)
        );
      } else {
        setResumeNonce((n) => n + 1);
      }
    }
  };

  const renderStallFallbackPill = () => {
    if (
      !stream ||
      !nextFallbackStream ||
      stallSuggestedStreamId !== stream.id ||
      dismissedStallStreamId === stream.id
    ) {
      return null;
    }
    return (
      <div
        className="absolute bottom-20 left-1/2 -translate-x-1/2 z-40 pointer-events-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="inline-flex items-center gap-2.5 bg-[#111116]/94 backdrop-blur-2xl border border-amber-400/25 px-3.5 py-2 shadow-[0_18px_48px_rgba(0,0,0,0.9)] chamfer-dock">
          <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-xs text-zinc-200 whitespace-nowrap">
            Buffering on <span className="font-semibold text-white uppercase">{stream.provider}</span>?
          </span>
          <button
            type="button"
            onClick={() => {
              setStallSuggestedStreamId("");
              onSelectStream?.(nextFallbackStream);
            }}
            className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-amber-400 hover:bg-amber-300 text-[#08080B] transition-colors cursor-pointer whitespace-nowrap"
          >
            Try {nextFallbackStream.provider}
          </button>
          <button
            type="button"
            onClick={() => setDismissedStallStreamId(stream.id)}
            aria-label="Dismiss buffering hint"
            className="p-1 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  const renderResumeToast = () => {
    if (!showResumeBanner) return null;
    const timestampLabel = formatResumeTimestamp(startAt);
    return (
      <div
        className="absolute top-20 left-1/2 -translate-x-1/2 z-40 pointer-events-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="inline-flex items-center gap-2.5 sm:gap-3 bg-[#111116]/94 backdrop-blur-2xl border border-white/[0.14] px-3.5 py-2 shadow-[0_18px_48px_rgba(0,0,0,0.9)] chamfer-dock">
          <span className="w-6 h-6 rounded-md bg-[#E2B788]/15 border border-[#E2B788]/35 flex items-center justify-center text-[#E2B788] flex-shrink-0">
            <RotateCcw className="w-3.5 h-3.5" />
          </span>

          <div className="flex items-center gap-1.5 text-xs whitespace-nowrap">
            <span className="text-zinc-300 font-medium">
              {isResumeActivatedForStream ? "Resumed at" : "Resume from"}
            </span>
            <span className="font-mono font-bold text-[#E2B788] tabular-nums">
              {timestampLabel}
              {!isResumeActivatedForStream ? "?" : ""}
            </span>
          </div>

          <span aria-hidden="true" className="w-[1px] h-4 bg-white/[0.12]" />

          <button
            type="button"
            onClick={handleTriggerResume}
            title={`Resume on ${stream?.provider || "current source"} at ${timestampLabel}`}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#E2B788] hover:bg-[#F0CCA3] text-[#08080B] transition-colors cursor-pointer whitespace-nowrap shadow-sm"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>{isResumeActivatedForStream ? "Re-sync" : "Resume"}</span>
          </button>

          {isResumeActivatedForStream && (
            <button
              type="button"
              onClick={() => {
                setActivatedStreamResumeKey("");
                if (!isExternalEmbed && videoRef.current) {
                  videoRef.current.currentTime = 0;
                } else {
                  setRestartNonce((n) => n + 1);
                }
                setDismissedResumeKey(resumeKey);
                onStartOver?.();
              }}
              className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md bg-white/[0.08] hover:bg-[#F4F4F5] text-zinc-200 hover:text-[#08080B] transition-colors cursor-pointer whitespace-nowrap"
            >
              Start Over
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setDismissedResumeKey(resumeKey);
              onResumeDismiss?.();
            }}
            aria-label="Close resume popup"
            title="Close"
            className="p-1 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  if (isLoadingStream) {
    return (
      <div className="relative w-full h-screen bg-player-bg flex flex-col items-center justify-center text-foreground">
        <div className="player-top-gradient absolute top-0 left-0 right-0 z-30 px-4 sm:px-6 pt-4 pb-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 rounded-full bg-[#111116]/85 hover:bg-[#1C1C24] border border-white/[0.12] hover:border-[#E2B788]/50 backdrop-blur-xl text-white transition-all cursor-pointer shadow-lg flex items-center justify-center flex-shrink-0"
              title="Back"
              aria-label="Back"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {title && (
                <h2 className="text-sm sm:text-base font-bold text-white drop-shadow truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs text-zinc-400 truncate">{subtitle}</p>
              )}
            </div>
          </div>
        </div>
        <Loader2 className="w-10 h-10 text-[#E2B788] animate-spin mb-3" />
        <p className="text-xs font-mono uppercase tracking-widest text-zinc-400">
          Loading stream...
        </p>
      </div>
    );
  }

  if (!stream) {
    return (
      <div className="w-full h-screen bg-player-bg flex items-center justify-center text-foreground">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-surface-elevated flex items-center justify-center mx-auto mb-4 text-muted-foreground">
            <Play className="w-8 h-8" />
          </div>
          <p className="text-muted-foreground mb-4">No playable source is currently available.</p>
          {onBack && (
            <button
              onClick={onBack}
              className="px-4 py-2 rounded-lg bg-surface-elevated hover:bg-surface-hover text-sm font-medium transition-colors cursor-pointer"
            >
              Go Back
            </button>
          )}
        </div>
      </div>
    );
  }

  // --- External Embed Mode (Videasy & Vidking Iframe providers) ---
  if (isExternalEmbed) {
    return (
      <div ref={containerRef} className="relative w-full h-screen bg-player-bg flex flex-col overflow-hidden">
        {/* Floating Top Nav Bar */}
        <div className="player-top-gradient absolute top-0 left-0 right-0 z-30 px-4 sm:px-6 pt-4 pb-10 pointer-events-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 rounded-full bg-[#111116]/85 hover:bg-[#1C1C24] border border-white/[0.12] hover:border-[#E2B788]/50 backdrop-blur-xl text-white transition-all cursor-pointer shadow-lg active:scale-95 flex items-center justify-center flex-shrink-0"
              title="Back"
              aria-label="Back"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {title && (
                <h2 className="text-sm sm:text-base font-bold text-white drop-shadow truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs text-zinc-400 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          {renderTopControlsDock()}
        </div>

        {/* Iframe player with full fullscreen permissions */}
        <div className="w-full h-full flex-1 relative bg-black">
          {renderResumeToast()}
          {renderStallFallbackPill()}
          <iframe
            ref={iframeRef}
            key={`${currentEpisodeId || "movie"}-${effectiveEmbedUrl}-${restartNonce}-${resumeNonce}`}
            src={effectiveEmbedUrl}
            onLoad={() => {
              if (effectiveResumeSeconds > 0 && stream) {
                sendEmbedResumeMessage(iframeRef.current, stream.provider, effectiveResumeSeconds);
              }
            }}
            className="w-full h-full border-0 absolute inset-0"
            allowFullScreen={true}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen *"
            title={title || "Video Player"}
          />
        </div>

        {/* Episodes Drawer */}
        {episodesDrawerNode}
      </div>
    );
  }

  // --- Direct HLS / Native Video Mode ---
  return (
    <div
      ref={containerRef}
      className="relative w-full h-screen bg-player-bg select-none"
      onMouseMove={showControls}
      onClick={togglePlay}
    >
      <video
        ref={videoRef}
        className="w-full h-full object-contain"
        playsInline
        preload="auto"
      />

      {/* Buffering */}
      {isBuffering && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Loader2 className="w-12 h-12 text-white animate-spin" />
        </div>
      )}

      {/* Resume Indicator Toast */}
      {renderResumeToast()}
      {renderStallFallbackPill()}

      {/* Controls overlay */}
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-300 pointer-events-none",
          controlsVisible ? "opacity-100" : "opacity-0"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="player-top-gradient absolute top-0 left-0 right-0 px-4 sm:px-6 pt-4 pb-12 pointer-events-auto">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onBack?.();
                }}
                className="w-10 h-10 rounded-full bg-[#111116]/85 hover:bg-[#1C1C24] border border-white/[0.12] hover:border-[#E2B788]/50 backdrop-blur-xl text-white transition-all cursor-pointer shadow-lg active:scale-95 flex items-center justify-center flex-shrink-0"
                title="Back"
                aria-label="Back"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                {title && (
                  <h2 className="text-sm sm:text-base font-bold text-white truncate">
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="text-xs text-zinc-400 truncate">{subtitle}</p>
                )}
              </div>
            </div>

            {renderTopControlsDock()}
          </div>
        </div>

        {/* Bottom controls */}
        <div className="player-bottom-gradient absolute bottom-0 left-0 right-0 px-4 md:px-6 pt-12 pb-4 pointer-events-auto space-y-2">
          {/* Progress bar */}
          <div
            ref={progressRef}
            className="relative h-1.5 hover:h-3 bg-white/20 rounded-full cursor-pointer transition-all group/bar"
            onClick={handleProgressClick}
            onMouseMove={handleProgressHover}
            onMouseLeave={() => setHoverTime(null)}
          >
            {/* Progress fill (clean Netflix white) */}
            <div
              className="absolute top-0 left-0 bottom-0 bg-white rounded-full shadow-sm"
              style={{ width: `${progressPct}%` }}
            />

            {/* Scrubber head */}
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-white rounded-full shadow-lg opacity-0 group-hover/bar:opacity-100 transition-opacity"
              style={{ left: `${progressPct}%` }}
            />

            {/* Hover tooltip */}
            {hoverTime !== null && (
              <div
                className="absolute bottom-full mb-2 -translate-x-1/2 px-2 py-1 rounded bg-[#1e1e1e] border border-white/10 text-white text-xs font-mono shadow-lg pointer-events-none"
                style={{ left: `${hoverX}px` }}
              >
                {formatTime(hoverTime)}
              </div>
            )}
          </div>

          {/* Control buttons */}
          <div className="flex items-center justify-between text-white">
            {/* Left: Play/Pause, Skip, Volume, Time */}
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlay}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                title={isPlaying ? "Pause (k)" : "Play (k)"}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
              </button>

              <button
                onClick={() => seek(-10)}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                title="Rewind 10s (j)"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                onClick={() => seek(10)}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                title="Forward 10s (l)"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              {/* Volume */}
              <div
                className="relative flex items-center"
                onMouseEnter={() => setShowVolume(true)}
                onMouseLeave={() => setShowVolume(false)}
              >
                <button
                  onClick={handleToggleMute}
                  className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                  title={isMuted ? "Unmute (m)" : "Mute (m)"}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-5 h-5" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                </button>

                {showVolume && (
                  <div className="w-20 pl-1 pr-2 py-2 flex items-center">
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={isMuted ? 0 : volume}
                      onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                      className="w-full h-1 bg-white/30 rounded-lg appearance-none cursor-pointer accent-white"
                    />
                  </div>
                )}
              </div>

              {/* Time display */}
              <div className="text-xs font-mono text-white/80 select-none">
                <span>{formatTime(currentTime)}</span>
                <span className="mx-1 text-white/40">/</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Right: Audio Track, Quality, Playback Speed, Fullscreen */}
            <div className="relative flex items-center gap-1.5">
              {audioTracks.length > 1 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQualityMenu(false);
                      setShowAudioMenu((v) => !v);
                    }}
                    className="px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs font-medium text-white/90 flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Audio Language"
                  >
                    <AudioIcon className="w-4 h-4" />
                    <span className="hidden sm:inline">
                      {audioTracks.find((t) => t.id === selectedAudio)?.name || "Audio"}
                    </span>
                  </button>
                  {showAudioMenu && (
                    <div className="absolute right-0 bottom-full mb-2 w-40 rounded-xl bg-[#121218]/98 backdrop-blur-2xl border border-white/[0.12] shadow-2xl p-1.5 z-50 space-y-0.5">
                      {audioTracks.map((track) => (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => {
                            if (hlsRef.current) {
                              hlsRef.current.audioTrack = track.id;
                            }
                            setSelectedAudio(track.id);
                            setShowAudioMenu(false);
                          }}
                          className={cn(
                            "w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer",
                            selectedAudio === track.id
                              ? "bg-[#2C2C32] text-white font-semibold"
                              : "text-zinc-300 hover:bg-white/[0.06]"
                          )}
                        >
                          <span className="truncate">{track.name}</span>
                          {selectedAudio === track.id && <Check className="w-3 h-3 text-[#E2B788]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {qualityLevels.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAudioMenu(false);
                      setShowQualityMenu((v) => !v);
                    }}
                    className="px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs font-mono font-semibold text-white/90 flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Video Quality (Auto prevents buffering)"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>
                      {selectedQuality === -1
                        ? "Auto"
                        : qualityLevels.find((q) => q.index === selectedQuality)?.label || "Auto"}
                    </span>
                  </button>
                  {showQualityMenu && (
                    <div className="absolute right-0 bottom-full mb-2 w-36 rounded-xl bg-[#121218]/98 backdrop-blur-2xl border border-white/[0.12] shadow-2xl p-1.5 z-50 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (hlsRef.current) {
                            hlsRef.current.currentLevel = -1;
                          }
                          setSelectedQuality(-1);
                          setShowQualityMenu(false);
                        }}
                        className={cn(
                          "w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer",
                          selectedQuality === -1
                            ? "bg-[#2C2C32] text-white font-semibold"
                            : "text-zinc-300 hover:bg-white/[0.06]"
                        )}
                      >
                        <span>Auto (ABR)</span>
                        {selectedQuality === -1 && <Check className="w-3 h-3 text-[#E2B788]" />}
                      </button>
                      {qualityLevels.map((lvl) => (
                        <button
                          key={lvl.index}
                          type="button"
                          onClick={() => {
                            if (hlsRef.current) {
                              hlsRef.current.currentLevel = lvl.index;
                            }
                            setSelectedQuality(lvl.index);
                            setShowQualityMenu(false);
                          }}
                          className={cn(
                            "w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer",
                            selectedQuality === lvl.index
                              ? "bg-[#2C2C32] text-white font-semibold"
                              : "text-zinc-300 hover:bg-white/[0.06]"
                          )}
                        >
                          <span>{lvl.label}</span>
                          {selectedQuality === lvl.index && <Check className="w-3 h-3 text-[#E2B788]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  const rates = [1, 1.25, 1.5, 0.75];
                  const nextRate = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
                  if (videoRef.current) videoRef.current.playbackRate = nextRate;
                  setPlaybackRate(nextRate);
                }}
                className="px-2 py-1.5 rounded-lg hover:bg-white/10 text-xs font-mono text-white/80 hover:text-white transition-colors cursor-pointer"
                title="Playback Speed"
              >
                {playbackRate}x
              </button>

              <button
                onClick={toggleFullscreen}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                title={isFullscreen ? "Exit Fullscreen (f)" : "Fullscreen (f)"}
              >
                {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Episodes Drawer */}
      {episodesDrawerNode}
    </div>
  );
}
