import { BaseMediaProvider } from "./provider";
import {
  MediaType,
  StreamType,
  Quality,
  type Stream,
  type ProviderCapability,
} from "./types";
import { getMediaById } from "../mock/data";
import { parseEpisodeInfo } from "@/lib/utils";

export interface ParsedMediaTarget {
  mediaType: MediaType;
  tmdbId?: number;
  anilistId?: number;
  season: number;
  episode: number;
}

/**
 * Normalizes a route mediaId and optional episodeId into numeric TMDB/AniList IDs
 * and season/episode indices for embed providers.
 */
export function parseMediaTarget(mediaId: string, episodeId?: string): ParsedMediaTarget {
  let mediaType: MediaType = MediaType.MOVIE;
  let tmdbId: number | undefined;
  let anilistId: number | undefined;
  let season = 1;
  let episode = 1;

  if (mediaId.startsWith("anilist-")) {
    mediaType = MediaType.ANIME;
    anilistId = parseInt(mediaId.replace("anilist-", ""), 10);
  } else if (mediaId.startsWith("tmdb-movie-")) {
    mediaType = MediaType.MOVIE;
    tmdbId = parseInt(mediaId.replace("tmdb-movie-", ""), 10);
  } else if (mediaId.startsWith("tmdb-tv-")) {
    mediaType = MediaType.SERIES;
    tmdbId = parseInt(mediaId.replace("tmdb-tv-", ""), 10);
  } else {
    const media = getMediaById(mediaId);
    if (media) {
      mediaType = media.type;
      tmdbId = media.externalIds?.tmdbId;
      anilistId = media.externalIds?.anilistId;
    }
  }

  if (episodeId) {
    const parsed = parseEpisodeInfo(episodeId);
    if (parsed) {
      season = parsed.season;
      episode = parsed.episode;
    }
  }

  return { mediaType, tmdbId, anilistId, season, episode };
}

export interface EmbedProviderDefinition {
  id: string;
  name: string;
  streamTitle: string;
  buildUrl: (target: ParsedMediaTarget) => string | null;
}

/**
 * Reusable streaming provider backed by an external iframe embed URL template.
 */
export class ConfigurableEmbedProvider extends BaseMediaProvider {
  readonly id: string;
  readonly name: string;
  readonly type = "streaming" as const;
  readonly capabilities: ProviderCapability[] = ["streaming"];

  private readonly def: EmbedProviderDefinition;

  constructor(def: EmbedProviderDefinition) {
    super();
    this.def = def;
    this.id = def.id;
    this.name = def.name;
  }

  buildPlayerUrl(params: {
    mediaType: MediaType;
    tmdbId?: number;
    anilistId?: number;
    season?: number;
    episode?: number;
  }): string | null {
    return this.def.buildUrl({
      mediaType: params.mediaType,
      tmdbId: params.tmdbId,
      anilistId: params.anilistId,
      season: params.season ?? 1,
      episode: params.episode ?? 1,
    });
  }

  async getStreams(mediaId: string, episodeId?: string): Promise<Stream[]> {
    const target = parseMediaTarget(mediaId, episodeId);
    const playerUrl = this.def.buildUrl(target);
    if (!playerUrl) return [];

    return [
      {
        id: `${this.id}-${mediaId}-${episodeId || "movie"}`,
        title: this.def.streamTitle,
        url: playerUrl,
        type: StreamType.EXTERNAL,
        quality: Quality.Q1080,
        isHls: false,
        provider: this.id,
      },
    ];
  }
}

