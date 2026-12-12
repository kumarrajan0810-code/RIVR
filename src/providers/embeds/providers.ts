import {
  ConfigurableEmbedProvider,
  type EmbedProviderDefinition,
  type ParsedMediaTarget,
} from "../core/embedProvider";
import { MediaType } from "../core/types";

function tmdbMovieOrTvUrl(
  target: ParsedMediaTarget,
  movieUrl: (tmdbId: number) => string,
  tvUrl: (tmdbId: number, season: number, episode: number) => string
): string | null {
  if (!target.tmdbId || Number.isNaN(target.tmdbId)) return null;
  return target.mediaType === MediaType.MOVIE
    ? movieUrl(target.tmdbId)
    : tvUrl(target.tmdbId, target.season, target.episode);
}

// Fast, verified active embed providers (sluggish >5s / timing-out hosts removed; VidCore added).
const DISCOVERED_EMBED_DEFINITIONS: EmbedProviderDefinition[] = [
  {
    id: "cinesrc",
    name: "CineSrc (Multi-Server)",
    streamTitle: "CineSrc Multi-Server",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://cinesrc.st/embed/movie/${id}?autoplay=true&color=FFFFFF`,
        (id, s, e) => `https://cinesrc.st/embed/tv/${id}?s=${s}&e=${e}&autoplay=true&autonext=false&color=FFFFFF`
      ),
  },
  {
    id: "vsembed",
    name: "VsEmbed (VidSrc)",
    streamTitle: "VsEmbed Stream",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vsembed.ru/embed/movie/${id}`,
        (id, s, e) => `https://vsembed.ru/embed/tv/${id}/${s}/${e}`
      ),
  },
  {
    id: "vidora",
    name: "Vidora Stream",
    streamTitle: "Vidora Fast",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vidora.ac/movie/${id}?autoplay=true`,
        (id, s, e) => `https://vidora.ac/tv/${id}/${s}/${e}?autoplay=true`
      ),
  },
  {
    id: "vidcore",
    name: "VidCore Cloud",
    streamTitle: "VidCore HD",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vidcore.io/movie/${id}?chromecast=false&autoPlay=true&theme=ffffff`,
        (id, s, e) => `https://vidcore.io/tv/${id}/${s}/${e}?chromecast=false&autoPlay=true&theme=ffffff&nextEpisode=true`
      ),
  },
  {
    id: "vidsrcsu",
    name: "VidSrc Su (Multi-Server)",
    streamTitle: "VidSrc Su HD",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vidsrc.su/embed/movie/${id}?autoplay=true`,
        (id, s, e) => `https://vidsrc.su/embed/tv/${id}/${s}/${e}?autoplay=true`
      ),
  },
  {
    id: "vidsrcsh",
    name: "VidSrc Sh (Multi-Server)",
    streamTitle: "VidSrc Sh HD",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vidsrc.sh/embed/movie/${id}`,
        (id, s, e) => `https://vidsrc.sh/embed/tv/${id}/${s}/${e}`
      ),
  },
  {
    id: "embed123",
    name: "123Embed Cloud (TikPho / GD)",
    streamTitle: "123Embed HD",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://play.123embed.net/mv/${id}`,
        (id, s, e) => `https://play.123embed.net/tv/${id}-S${s}/${e}`
      ),
  },
];

export const discoveredEmbedProviders = DISCOVERED_EMBED_DEFINITIONS.map(
  (def) => new ConfigurableEmbedProvider(def)
);
