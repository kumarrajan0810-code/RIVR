import { NextResponse } from "next/server";
import { Quality, StreamType, type Stream, type Subtitle, SubtitleFormat } from "@/providers/core/types";

interface CineruvSource {
  id?: string;
  name?: string;
  url?: string;
  type?: string;
  quality?: string;
  language?: string;
}

interface CineruvSubtitle {
  url?: string;
  lang?: string;
  language?: string;
  label?: string;
}

interface CineruvApiResponse {
  success?: boolean;
  primarySources?: CineruvSource[];
  allProviders?: Record<string, CineruvSource[]>;
  subtitles?: CineruvSubtitle[];
}

const DIRECT_CORS_HOST_PATTERN = /(?:^|\.)(?:fcxmb|hscow)\.com$/i;

/**
 * Extracts a direct browser-playable HLS URL (Access-Control-Allow-Origin: *, no Referer lock)
 * from either a raw CDN URL or a CineRuv proxy wrapper URL.
 */
function extractDirectCdnUrl(rawOrProxiedUrl?: string): string | null {
  if (!rawOrProxiedUrl) return null;
  try {
    const outer = new URL(rawOrProxiedUrl);
    if (DIRECT_CORS_HOST_PATTERN.test(outer.hostname)) {
      return outer.toString();
    }
    const innerRaw = outer.searchParams.get("url");
    if (!innerRaw) return null;
    const inner = new URL(innerRaw);
    if (DIRECT_CORS_HOST_PATTERN.test(inner.hostname)) {
      return inner.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function inferQualityFromUrl(directUrl: string, reportedQuality?: string): Quality {
  if (/\/(?:2160|4k)\//i.test(directUrl)) return Quality.Q2160;
  if (/\/1080\//i.test(directUrl)) return Quality.Q1080;
  if (/\/720\//i.test(directUrl)) return Quality.Q720;
  if (/\/480\//i.test(directUrl)) return Quality.Q480;
  if (/\/360\//i.test(directUrl)) return Quality.Q360;

  if (reportedQuality) {
    if (/2160|4k/i.test(reportedQuality)) return Quality.Q2160;
    if (/1080/i.test(reportedQuality)) return Quality.Q1080;
    if (/720/i.test(reportedQuality)) return Quality.Q720;
    if (/480/i.test(reportedQuality)) return Quality.Q480;
  }
  return Quality.Q720;
}

function normalizeLanguage(lang?: string): string {
  const clean = (lang || "").trim().toLowerCase();
  if (!clean || clean === "en" || clean === "eng" || clean === "english") return "english";
  return clean;
}

function formatLanguageLabel(lang: string): string {
  return lang.charAt(0).toUpperCase() + lang.slice(1);
}

function qualityRank(q: Quality): number {
  switch (q) {
    case Quality.Q2160:
      return 5;
    case Quality.Q1080:
      return 4;
    case Quality.Q720:
      return 3;
    case Quality.Q480:
      return 2;
    case Quality.Q360:
      return 1;
    default:
      return 2;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tmdbId = searchParams.get("tmdbId");
  const type = searchParams.get("type") === "tv" ? "tv" : "movie";
  const season = searchParams.get("season") || "1";
  const episode = searchParams.get("episode") || "1";

  if (!tmdbId || !/^\d+$/.test(tmdbId)) {
    return NextResponse.json({ streams: [], subtitles: [] }, { status: 400 });
  }

  const upstream = new URL("https://api.cineruv.website/api/stream");
  upstream.searchParams.set("tmdbId", tmdbId);
  upstream.searchParams.set("type", type);
  if (type === "tv") {
    upstream.searchParams.set("season", season);
    upstream.searchParams.set("episode", episode);
  }

  const t0 = Date.now();
  try {
    const res = await fetch(upstream.toString(), {
      signal: AbortSignal.timeout(4_500),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json({ streams: [], subtitles: [] });
    }

    const data = (await res.json()) as CineruvApiResponse;
    const latencyMs = Date.now() - t0;

    const allRaw: CineruvSource[] = [...(data.primarySources || [])];
    if (data.allProviders) {
      for (const group of Object.values(data.allProviders)) {
        if (Array.isArray(group)) allRaw.push(...group);
      }
    }

    const deduped = new Map<
      string,
      { url: string; lang: string; quality: Quality; sourceId: string }
    >();

    for (const src of allRaw) {
      const directUrl = extractDirectCdnUrl(src.url);
      if (!directUrl) continue;

      const lang = normalizeLanguage(src.language);
      const quality = inferQualityFromUrl(directUrl, src.quality);
      const existing = deduped.get(directUrl);
      if (!existing || (lang === "english" && existing.lang !== "english")) {
        deduped.set(directUrl, {
          url: directUrl,
          lang,
          quality,
          sourceId: src.id || "direct",
        });
      }
    }

    // Order: English HD (>=720p) first, then other languages HD, then SD (480p)
    const candidates = Array.from(deduped.values()).sort((a, b) => {
      const aEn = a.lang === "english" ? 0 : 1;
      const bEn = b.lang === "english" ? 0 : 1;
      if (aEn !== bEn) return aEn - bEn;
      return qualityRank(b.quality) - qualityRank(a.quality);
    });

    const subtitles: Subtitle[] = (data.subtitles || [])
      .filter((s) => Boolean(s.url))
      .slice(0, 12)
      .map((s, i) => ({
        id: `cineruv-sub-${i}`,
        language: s.lang || s.language || "en",
        label: s.label || s.lang || s.language || "Subtitles",
        url: s.url as string,
        format: (s.url || "").includes(".srt") ? SubtitleFormat.SRT : SubtitleFormat.VTT,
        provider: "cineruv",
      }));

    // Keep distinct, non-bloated tracks: up to 2 English + 1 per non-English language (max 5 total)
    const streams: Stream[] = [];
    const seenLangCounts = new Map<string, number>();

    for (const item of candidates) {
      const count = seenLangCounts.get(item.lang) || 0;
      const limit = item.lang === "english" ? 2 : 1;
      if (count >= limit) continue;
      if (streams.length >= 5) break;
      seenLangCounts.set(item.lang, count + 1);

      const isPrimaryEn = item.lang === "english" && count === 0;
      const isSecondaryEn = item.lang === "english" && count === 1;
      const providerId = isPrimaryEn
        ? "cineruv"
        : isSecondaryEn
          ? "cineruv-alt"
          : `cineruv-${item.lang}`;

      streams.push({
        id: `cineruv-${providerId}-${streams.length}`,
        title: `Revara Direct (${formatLanguageLabel(item.lang)} · ${item.quality})`,
        url: item.url,
        type: StreamType.HLS,
        quality: item.quality,
        language: item.lang,
        subtitles,
        isHls: true,
        provider: providerId,
        healthStatus: "fast",
        latencyMs,
      });
    }

    return NextResponse.json(
      { streams, subtitles },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch {
    return NextResponse.json({ streams: [], subtitles: [] });
  }
}
