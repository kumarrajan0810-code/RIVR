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

// Ordered by verified live response speed; blocked/403 domains (cinezo, vidcine) removed.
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
    id: "vidbolt",
    name: "VidBolt (Multi-Audio)",
    streamTitle: "VidBolt Multi-Audio",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vidbolt.pro/embed/movie/${id}?autoPlay=true&theme=%23ffffff`,
        (id, s, e) => `https://vidbolt.pro/embed/tv/${id}/${s}/${e}?autoPlay=true&theme=%23ffffff`
      ),
  },
  {
    id: "vidup",
    name: "VidUp Cloud",
    streamTitle: "VidUp Stream",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vidup.to/movie/${id}?autoPlay=true`,
        (id, s, e) => `https://vidup.to/tv/${id}/${s}/${e}?autoPlay=true`
      ),
  },
  {
    id: "vsembed",
    name: "VsEmbed (VidSrc)",
    streamTitle: "VsEmbed Backup",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vsembed.ru/embed/movie/${id}`,
        (id, s, e) => `https://vsembed.ru/embed/tv/${id}/${s}/${e}`
      ),
  },
  {
    id: "vidqueen",
    name: "VidQueen (4K UHD)",
    streamTitle: "VidQueen UHD",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://player.vidqueen.st/embed/movie/${id}?autoplay=true&primarycolor=ffffff`,
        (id, s, e) => `https://player.vidqueen.st/embed/tv/${id}/${s}/${e}?autoplay=true&primarycolor=ffffff`
      ),
  },
  {
    id: "vidfast",
    name: "VidFast Cloud",
    streamTitle: "VidFast Cloud",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://vidfast.vc/movie/${id}?autoPlay=true&theme=FFFFFF`,
        (id, s, e) =>
          `https://vidfast.vc/tv/${id}/${s}/${e}?autoPlay=true&nextButton=true&autoNext=true&theme=FFFFFF`
      ),
  },
  {
    id: "vidmario",
    name: "VidMario HD",
    streamTitle: "VidMario HD",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://player.vidmario.net/embed/movie/${id}?autoplay=true&primarycolor=ffffff`,
        (id, s, e) => `https://player.vidmario.net/embed/tv/${id}/${s}/${e}?autoplay=true&primarycolor=ffffff`
      ),
  },
  {
    id: "vidgold",
    name: "VidGold (4K UHD)",
    streamTitle: "VidGold UHD",
    buildUrl: (t) =>
      tmdbMovieOrTvUrl(
        t,
        (id) => `https://player.vidgold.net/embed/movie/${id}?autoplay=true&primarycolor=ffffff`,
        (id, s, e) => `https://player.vidgold.net/embed/tv/${id}/${s}/${e}?autoplay=true&primarycolor=ffffff`
      ),
  },
];

export const discoveredEmbedProviders = DISCOVERED_EMBED_DEFINITIONS.map(
  (def) => new ConfigurableEmbedProvider(def)
);
