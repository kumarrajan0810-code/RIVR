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
}

export const PROVIDER_PROBE_TARGETS: ProviderProbeTarget[] = [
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
    backendUrl: "https://api.atlantic.st/api/v1/ui-config",
  },
  { provider: "cinesrc", url: "https://cinesrc.st/embed/movie/786892" },
  { provider: "vsembed", url: "https://vsembed.ru/embed/movie/786892" },
  { provider: "cinepro", url: "https://www.2embed.cc/embed/786892" },
  { provider: "autoembed", url: "https://anyembed.xyz/embed/tmdb-movie-786892" },
  { provider: "vidlink", url: "https://vidlink.pro/movie/786892" },
  { provider: "vidora", url: "https://vidora.ac/movie/786892" },
  { provider: "vidcore", url: "https://vidcore.io/movie/786892" },
  {
    provider: "vidsrcsu",
    url: "https://vidsrc.su/embed/movie/786892",
    backendUrl: "https://themoviedb.vidsrc.su/api/time",
  },
  { provider: "vidsrcsh", url: "https://vidsrc.sh/embed/movie/786892" },
  { provider: "embed123", url: "https://play.123embed.net/mv/786892" },
  { provider: "vidrift", url: "https://embed.vidrift.net/embed/movie/786892" },
];

export function classifyProviderLatency(ok: boolean, latencyMs: number): ProviderHealthStatus {
  if (!ok) return "down";
  if (latencyMs < 1_800) return "fast";
  if (latencyMs < 3_000) return "moderate";
  return "slow";
}
