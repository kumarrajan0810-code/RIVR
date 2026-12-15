import type { ProviderHealthStatus } from "@/providers/core/types";

export interface ProviderHealthEntry {
  provider: string;
  status: ProviderHealthStatus;
  latencyMs: number;
  httpStatus: number;
  ok: boolean;
}

export interface ProviderProbeTarget {
  provider: string;
  url: string;
  backendUrl?: string;
  backendHeaders?: Record<string, string>;
  allowBackend403AsReachable?: boolean;
  /** Treat HTTP 403 on anti-bot TLS checks as reachable but demoted to slow */
  allowEmbed403AsSlow?: boolean;
  /** Cap best reported health status when upstream video CDN is known to throttle */
  maxHealthStatus?: ProviderHealthStatus;
}

export const PROVIDER_PROBE_TARGETS: ProviderProbeTarget[] = [
  {
    provider: "cineruv",
    url: "https://api.cineruv.website/api/stream?tmdbId=786892&type=movie",
  },
  {
    provider: "vumeto",
    url: "https://player.vumeto.live/embed/movie/786892?autoplay=true&autonext=false",
  },
  {
    provider: "vidcore",
    url: "https://vidcore.io/movie/786892?autoplay=true",
  },
  {
    provider: "zxcstream",
    url: "https://zxcstream.cc/player/movie/786892?autoplay=true",
  },
  {
    provider: "cinezo",
    url: "https://player.cinezo.live/embed/movie/786892?autoplay=true",
  },
  {
    provider: "vidfast",
    url: "https://vidfast.vc/movie/786892?autoPlay=true",
  },
  {
    provider: "vidnest",
    url: "https://vidnest.fun/movie/786892",
  },
  {
    provider: "vidy",
    url: "https://www.vidy.st/movie/786892",
    backendUrl: "https://api.wecollege.net/seed?mediaId=786892",
    backendHeaders: {
      Origin: "https://www.vidy.st",
      Referer: "https://www.vidy.st/",
    },
    allowBackend403AsReachable: true,
  },
  {
    provider: "atlantic",
    url: "https://atlantic.st/embed/movie/786892",
  },
  { provider: "cinesrc", url: "https://cinesrc.st/embed/movie/786892" },
  { provider: "cinepro", url: "https://www.2embed.cc/embed/786892" },
  { provider: "vidora", url: "https://vidora.ac/movie/786892" },
  {
    provider: "vidsrcsu",
    url: "https://vidsrc.su/embed/movie/786892",
    backendUrl: "https://themoviedb.vidsrc.su/api/time",
  },
];

export function classifyProviderLatency(ok: boolean, latencyMs: number): ProviderHealthStatus {
  if (!ok) return "down";
  if (latencyMs < 1_800) return "fast";
  if (latencyMs < 3_000) return "moderate";
  return "slow";
}
