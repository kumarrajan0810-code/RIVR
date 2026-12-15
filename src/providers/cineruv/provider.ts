import { BaseMediaProvider } from "../core/provider";
import { parseMediaTarget } from "../core/embedProvider";
import { MediaType, type ProviderCapability, type Stream } from "../core/types";

export class CineruvDirectProvider extends BaseMediaProvider {
  readonly id = "cineruv";
  readonly name = "Revara Direct (Zero-Buffer HLS)";
  readonly type = "streaming" as const;
  readonly capabilities: ProviderCapability[] = ["streaming"];

  async getStreams(
    mediaId: string,
    episodeId?: string,
    overrideTmdbId?: number
  ): Promise<Stream[]> {
    const target = parseMediaTarget(mediaId, episodeId);
    const tmdbId = overrideTmdbId ?? target.tmdbId;
    if (!tmdbId || Number.isNaN(tmdbId)) return [];

    const typeParam = target.mediaType === MediaType.MOVIE ? "movie" : "tv";
    const params = new URLSearchParams({
      tmdbId: String(tmdbId),
      type: typeParam,
    });
    if (typeParam === "tv") {
      params.set("season", String(target.season));
      params.set("episode", String(target.episode));
    }

    // On client browser, route through Revara API so origin/CORS never fails on deployed domains
    if (typeof window !== "undefined") {
      try {
        const res = await fetch(`/api/streams/cineruv?${params.toString()}`, {
          signal: AbortSignal.timeout(4_200),
        });
        if (!res.ok) return [];
        const data = (await res.json()) as { streams?: Stream[] };
        return Array.isArray(data.streams) ? data.streams : [];
      } catch {
        return [];
      }
    }

    return [];
  }
}

export const cineruvProvider = new CineruvDirectProvider();
