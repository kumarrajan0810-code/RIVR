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

function tmdbOrAnimeUrl(
  target: ParsedMediaTarget,
  movieUrl: (tmdbId: number) => string,
  tvUrl: (tmdbId: number, season: number, episode: number) => string,
  animeUrl: (anilistId: number, episode: number) => string
): string | null {
  if (target.mediaType === MediaType.ANIME && target.anilistId && !Number.isNaN(target.anilistId)) {
    return animeUrl(target.anilistId, target.episode);
  }
  return tmdbMovieOrTvUrl(target, movieUrl, tvUrl);
}

// Fast, verified active global embed providers (benchmarked CDN speeds & clean embed policy).
const DISCOVERED_EMBED_DEFINITIONS: EmbedProviderDefinition[] = [
  {
    id: "vumetokumo",
    name: "Vumeto Kumo (Fast CDN)",
    streamTitle: "Vumeto Kumo (Fast Multi-Audio)",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://player.vumeto.live/embed/movie/${id}?server=kumo&autoplay=true&autonext=false`,
        (id, s, e) =>
          `https://player.vumeto.live/embed/tv/${id}/${s}/${e}?server=kumo&autoplay=true&autonext=false`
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
    id: "vidapi",
    name: "VidAPI Multi-Server",
    streamTitle: "VidAPI Multi-Server",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vidapi.site/embed/movie/${id}`,
        (id, s, e) => `https://vidapi.site/embed/tv/${id}/${s}/${e}`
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
  {
    id: "xxiku",
    name: "XXIKU (Multi-Server + Anime)",
    streamTitle: "XXIKU Multi-Server",
    buildUrl: (t) =>
      tmdbOrAnimeUrl(
        t,
        (id) => `https://player.xxiku.com/embed/movie/${id}`,
        (id, s, e) => `https://player.xxiku.com/embed/tv/${id}/${s}/${e}`,
        (anilistId, e) => `https://player.xxiku.com/embed/anime/${anilistId}/${e}`
      ),
  },
  {
    id: "peachify",
    name: "Peachify (Sandboxed HD)",
    streamTitle: "Peachify Clean HD",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://peachify.net/movie/${id}?autoplay=true`,
        (id, s, e) => `https://peachify.net/tv/${id}/${s}/${e}?autoplay=true`
      ),
  },
  {
    id: "vidly",
    name: "Vidly (Ad-Free Multi-Audio)",
    streamTitle: "Vidly Multi-Audio",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vidly.pro/embed/movie/${id}`,
        (id, s, e) => `https://vidly.pro/embed/tv/${id}/${s}/${e}`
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
];

export const discoveredEmbedProviders = DISCOVERED_EMBED_DEFINITIONS.map(
  (def) => new ConfigurableEmbedProvider(def)
);
