import type { MediaItem } from "@/providers/core/types";

export type CatalogSort = "popularity" | "rating" | "newest" | "title";

const COUNTRY_LANGUAGE_MAP: Record<string, string[]> = {
  JP: ["ja"],
  KR: ["ko"],
  FR: ["fr"],
  DE: ["de"],
  ES: ["es"],
  IT: ["it"],
  IN: ["hi", "ta", "te", "ml", "kn", "bn"],
  CN: ["zh"],
  TH: ["th"],
  TR: ["tr"],
  BR: ["pt"],
  MX: ["es"],
  US: ["en"],
  GB: ["en"],
  CA: ["en", "fr"],
  AU: ["en"],
};

const GENRE_ALIASES: Record<string, string[]> = {
  "sci-fi": ["sci-fi", "science fiction", "sci-fi & fantasy"],
  "science fiction": ["science fiction", "sci-fi", "sci-fi & fantasy"],
  "sci-fi & fantasy": ["sci-fi & fantasy", "sci-fi", "science fiction", "fantasy"],
  fantasy: ["fantasy", "sci-fi & fantasy"],
  action: ["action", "action & adventure"],
  adventure: ["adventure", "action & adventure"],
  "action & adventure": ["action & adventure", "action", "adventure"],
  war: ["war", "war & politics"],
  "war & politics": ["war & politics", "war"],
};

/** Sort media items using the shared catalog sort modes. */
export function sortMediaItems(items: MediaItem[], sort: CatalogSort): MediaItem[] {
  const copy = [...items];
  if (sort === "rating") {
    return copy.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  }
  if (sort === "newest") {
    return copy.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  }
  if (sort === "title") {
    return copy.sort((a, b) => a.title.localeCompare(b.title));
  }
  return copy.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
}

/** Check whether a media item matches a selected genre name or TMDB/AniList alias. */
export function itemMatchesGenre(item: MediaItem, genreName: string): boolean {
  const needle = genreName.trim().toLowerCase();
  if (!needle) return true;
  const aliases = GENRE_ALIASES[needle] ?? [needle];

  return item.genres.some((g) => {
    const candidate = g.name.trim().toLowerCase();
    return aliases.some((alias) => candidate === alias || candidate.includes(alias));
  });
}

/** Apply genre, year, country/language, and sort filters to a list of media items. */
export function filterAndSortMediaItems(
  items: MediaItem[],
  options: {
    genres?: string[];
    years?: number[];
    countries?: string[];
    sort?: CatalogSort;
  }
): MediaItem[] {
  let result = [...items];
  const { genres = [], years = [], countries = [], sort = "popularity" } = options;

  if (genres.length > 0) {
    result = result.filter((item) => genres.some((g) => itemMatchesGenre(item, g)));
  }

  if (years.length > 0) {
    const yearSet = new Set(years);
    result = result.filter((item) => Boolean(item.year && yearSet.has(item.year)));
  }

  if (countries.length > 0) {
    const allowedLangs = new Set(
      countries.flatMap((c) => COUNTRY_LANGUAGE_MAP[c.toUpperCase()] || ["en"])
    );
    const hasLanguageMetadata = result.some((item) => Boolean(item.language));
    if (hasLanguageMetadata) {
      result = result.filter(
        (item) => Boolean(item.language && allowedLangs.has(item.language.toLowerCase()))
      );
    }
  }

  return sortMediaItems(result, sort);
}
