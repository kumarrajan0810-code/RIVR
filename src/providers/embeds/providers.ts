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

// Fast, verified active global embed providers (benchmarked & verified across Movie + TV).
const DISCOVERED_EMBED_DEFINITIONS: EmbedProviderDefinition[] = [
  {
    id: "vumeto",
    name: "Vumeto (9-Server Auto)",
    streamTitle: "Vumeto Multi-CDN",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://player.vumeto.live/embed/movie/${id}?autoplay=true&autonext=false`,
        (id, s, e) =>
          `https://player.vumeto.live/embed/tv/${id}/${s}/${e}?autoplay=true&autonext=false`
      ),
  },
  {
    id: "zxcstream",
    name: "ZXCStream (Ad-Free HD)",
    streamTitle: "ZXCStream Ad-Free HD",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://zxcstream.cc/player/movie/${id}?autoplay=true`,
        (id, s, e) => `https://zxcstream.cc/player/tv/${id}/${s}/${e}?autoplay=true`
      ),
  },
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
    id: "vidfast",
    name: "VidFast Cloud",
    streamTitle: "VidFast Cloud HD",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vidfast.vc/movie/${id}?autoPlay=true&theme=FFFFFF`,
        (id, s, e) =>
          `https://vidfast.vc/tv/${id}/${s}/${e}?autoPlay=true&nextButton=true&autoNext=true&theme=FFFFFF`
      ),
  },
  {
    id: "cinezo",
    name: "Cinezo Multi-CDN",
    streamTitle: "Cinezo Multi-CDN",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://player.cinezo.live/embed/movie/${id}?autoplay=true&poster=true&chromecast=false&download=false`,
        (id, s, e) =>
          `https://player.cinezo.live/embed/tv/${id}/${s}/${e}?autoplay=true&poster=true&chromecast=false&download=false`
      ),
  },
  {
    id: "vidnest",
    name: "VidNest Cloud",
    streamTitle: "VidNest Multi-Server",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vidnest.fun/movie/${id}`,
        (id, s, e) => `https://vidnest.fun/tv/${id}/${s}/${e}`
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
    id: "vidcore",
    name: "VidCore (Clean HD)",
    streamTitle: "VidCore Clean HD",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vidcore.io/movie/${id}?autoplay=true`,
        (id, s, e) => `https://vidcore.io/tv/${id}/${s}/${e}?autoplay=true`
      ),
  },
];

export const discoveredEmbedProviders = DISCOVERED_EMBED_DEFINITIONS.map(
  (def) => new ConfigurableEmbedProvider(def)
);
