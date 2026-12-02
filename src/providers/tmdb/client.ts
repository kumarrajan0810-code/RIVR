import {
  mapTMDBMovieToMediaItem,
  mapTMDBTVToMediaItem,
  mapTMDBSeasonToEpisodes,
} from "./mapper";
import type { TMDBMovieRaw, TMDBTVRaw, TMDBSeasonRaw } from "./types";
import type { MediaItem, Episode, SearchResult } from "../core/types";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const DEFAULT_TMDB_API_KEY = "96b40e1533d4a4d054400e11df3a7cc1";

export class TMDBClient {
  private apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey =
      apiKey ||
      process.env.TMDB_API_KEY ||
      process.env.NEXT_PUBLIC_TMDB_API_KEY ||
      DEFAULT_TMDB_API_KEY;
  }

  setApiKey(key: string) {
    this.apiKey = key;
  }

  hasApiKey(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  private async fetchFromTMDB<T>(path: string, params: Record<string, string | number | boolean> = {}): Promise<T | null> {
    if (!this.hasApiKey()) {
      return null;
    }

    const url = new URL(`${TMDB_BASE_URL}${path}`);
    url.searchParams.set("api_key", this.apiKey);

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    });

    const maxRetries = 2;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const res = await fetch(url.toString(), {
          next: { revalidate: 3600 }, // Cache 1 hour
        });

        if (!res.ok) {
          if (res.status === 401) {
            console.warn("TMDB API Key is invalid or unauthorized.");
          }
          return null;
        }

        return await res.json();
      } catch (err) {
        if (attempt === maxRetries) {
          console.error(`TMDB fetch error on ${path} after ${maxRetries + 1} attempts:`, err);
          return null;
        }
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
    return null;
  }

  async searchMovies(query: string, page = 1, year?: number): Promise<SearchResult> {
    const params: Record<string, string | number | boolean> = { query, page, include_adult: false };
    if (year) {
      params.primary_release_year = year;
    }
    const data = await this.fetchFromTMDB<{
      results: TMDBMovieRaw[];
      total_results: number;
      page: number;
      total_pages: number;
    }>("/search/movie", params);

    if (!data) return { items: [], total: 0, page: 1, totalPages: 0 };

    return {
      items: data.results.map(mapTMDBMovieToMediaItem),
      total: data.total_results,
      page: data.page,
      totalPages: data.total_pages,
    };
  }

  async searchTV(query: string, page = 1, year?: number): Promise<SearchResult> {
    const params: Record<string, string | number | boolean> = { query, page, include_adult: false };
    if (year) {
      params.first_air_date_year = year;
    }
    const data = await this.fetchFromTMDB<{
      results: TMDBTVRaw[];
      total_results: number;
      page: number;
      total_pages: number;
    }>("/search/tv", params);

    if (!data) return { items: [], total: 0, page: 1, totalPages: 0 };

    return {
      items: data.results.map(mapTMDBTVToMediaItem),
      total: data.total_results,
      page: data.page,
      totalPages: data.total_pages,
    };
  }

  async getTrendingMovies(timeWindow = "day"): Promise<MediaItem[]> {
    const data = await this.fetchFromTMDB<{ results: TMDBMovieRaw[] }>(
      `/trending/movie/${timeWindow}`
    );
    return (data?.results || []).map(mapTMDBMovieToMediaItem);
  }

  async getTrendingTV(timeWindow = "day"): Promise<MediaItem[]> {
    const data = await this.fetchFromTMDB<{ results: TMDBTVRaw[] }>(
      `/trending/tv/${timeWindow}`
    );
    return (data?.results || []).map(mapTMDBTVToMediaItem);
  }

  async getPopularMovies(page = 1, genreId?: string, year?: number): Promise<MediaItem[]> {
    const isDiscover = Boolean(genreId || year);
    const endpoint = isDiscover ? "/discover/movie" : "/movie/popular";
    const params: Record<string, string | number | boolean> = { page };
    if (genreId) params.with_genres = genreId;
    if (year) params.primary_release_year = year;
    if (isDiscover) params.sort_by = "popularity.desc";

    const data = await this.fetchFromTMDB<{ results: TMDBMovieRaw[] }>(endpoint, params);
    return (data?.results || []).map(mapTMDBMovieToMediaItem);
  }

  async getPopularTV(page = 1, genreId?: string, year?: number): Promise<MediaItem[]> {
    const isDiscover = Boolean(genreId || year);
    const endpoint = isDiscover ? "/discover/tv" : "/tv/popular";
    const params: Record<string, string | number | boolean> = { page };
    if (genreId) params.with_genres = genreId;
    if (year) params.first_air_date_year = year;
    if (isDiscover) params.sort_by = "popularity.desc";

    const data = await this.fetchFromTMDB<{ results: TMDBTVRaw[] }>(endpoint, params);
    return (data?.results || []).map(mapTMDBTVToMediaItem);
  }

  async discoverCatalog(options: {
    type: "movie" | "tv";
    genreIds?: string[];
    years?: number[];
    countries?: string[];
    sort?: "popularity" | "rating" | "newest" | "title";
    page?: number;
  }): Promise<MediaItem[]> {
    const { type, genreIds = [], years = [], countries = [], sort = "popularity", page = 1 } = options;
    const endpoint = type === "movie" ? "/discover/movie" : "/discover/tv";
    const params: Record<string, string | number | boolean> = { page };

    if (genreIds.length > 0) {
      params.with_genres = genreIds.join("|");
    }
    if (years.length === 1) {
      if (type === "movie") params.primary_release_year = years[0];
      else params.first_air_date_year = years[0];
    } else if (years.length > 1) {
      const minYear = Math.min(...years);
      const maxYear = Math.max(...years);
      if (type === "movie") {
        params["primary_release_date.gte"] = `${minYear}-01-01`;
        params["primary_release_date.lte"] = `${maxYear}-12-31`;
      } else {
        params["first_air_date.gte"] = `${minYear}-01-01`;
        params["first_air_date.lte"] = `${maxYear}-12-31`;
      }
    }
    if (countries.length > 0) {
      params.with_origin_country = countries.join("|");
    }

    if (sort === "rating") {
      params.sort_by = "vote_average.desc";
      params["vote_count.gte"] = 150;
    } else if (sort === "newest") {
      params.sort_by = type === "movie" ? "primary_release_date.desc" : "first_air_date.desc";
      params["vote_count.gte"] = 30;
    } else if (sort === "title") {
      params.sort_by = type === "movie" ? "title.asc" : "name.asc";
      params["vote_count.gte"] = 50;
    } else {
      params.sort_by = "popularity.desc";
    }

    const data = await this.fetchFromTMDB<{ results: any[] }>(endpoint, params);
    if (!data?.results) return [];
    return data.results.map((r) =>
      type === "movie" ? mapTMDBMovieToMediaItem(r) : mapTMDBTVToMediaItem(r)
    );
  }

  async getMovie(id: number): Promise<MediaItem | null> {
    const data = await this.fetchFromTMDB<TMDBMovieRaw>(`/movie/${id}`, {
      append_to_response: "credits",
    });
    if (!data) return null;
    return mapTMDBMovieToMediaItem(data);
  }

  async getTVShow(id: number): Promise<MediaItem | null> {
    const data = await this.fetchFromTMDB<TMDBTVRaw>(`/tv/${id}`, {
      append_to_response: "credits",
    });
    if (!data) return null;
    return mapTMDBTVToMediaItem(data);
  }

  async getSeasonEpisodes(tvId: number, seasonNumber: number): Promise<Episode[]> {
    const data = await this.fetchFromTMDB<TMDBSeasonRaw>(
      `/tv/${tvId}/season/${seasonNumber}`
    );
    if (!data) return [];
    return mapTMDBSeasonToEpisodes(`tmdb-tv-${tvId}`, data);
  }

  async getRecommendations(type: "movie" | "tv", id: number): Promise<MediaItem[]> {
    const data = await this.fetchFromTMDB<{ results: any[] }>(
      `/${type}/${id}/recommendations`
    );
    if (!data?.results) return [];
    return data.results.map((r) =>
      type === "movie" ? mapTMDBMovieToMediaItem(r) : mapTMDBTVToMediaItem(r)
    );
  }

  async getByNetwork(networkId: number | string, page = 1): Promise<MediaItem[]> {
    const data = await this.fetchFromTMDB<{ results: TMDBTVRaw[] }>("/discover/tv", {
      with_networks: networkId,
      sort_by: "popularity.desc",
      "vote_count.gte": 150,
      without_genres: "10767,10763",
      page,
    });
    return (data?.results || []).map(mapTMDBTVToMediaItem);
  }

  async getByWatchProvider(providerId: number, type: "movie" | "tv" = "tv", page = 1): Promise<MediaItem[]> {
    const endpoint = type === "movie" ? "/discover/movie" : "/discover/tv";
    const data = await this.fetchFromTMDB<{ results: any[] }>(endpoint, {
      with_watch_providers: providerId,
      watch_region: "US",
      with_watch_monetization_types: "flatrate",
      sort_by: "popularity.desc",
      "vote_count.gte": 100,
      page,
    });
    if (!data?.results) return [];
    return data.results.map((r) =>
      type === "movie" ? mapTMDBMovieToMediaItem(r) : mapTMDBTVToMediaItem(r)
    );
  }

  async getPersonDetails(personId: number) {
    type TMDBCombinedCredit = (TMDBMovieRaw | TMDBTVRaw) & {
      media_type?: string;
      job?: string;
    };

    const data = await this.fetchFromTMDB<{
      id: number;
      name: string;
      biography?: string;
      birthday?: string;
      place_of_birth?: string;
      profile_path?: string | null;
      known_for_department?: string;
      combined_credits?: {
        crew?: TMDBCombinedCredit[];
        cast?: TMDBCombinedCredit[];
      };
    }>(`/person/${personId}`, {
      append_to_response: "combined_credits",
    });
    if (!data) return null;

    const isDirector = data.known_for_department === "Directing";

    const toUniqueMediaItems = (credits: TMDBCombinedCredit[]): MediaItem[] => {
      const mapped = credits
        .filter((c) => Boolean(c.poster_path || c.backdrop_path))
        .map((c) =>
          c.media_type === "movie"
            ? mapTMDBMovieToMediaItem(c as TMDBMovieRaw)
            : mapTMDBTVToMediaItem(c as TMDBTVRaw)
        );
      return mapped.filter((v, i, a) => a.findIndex((t) => t.id === v.id) === i);
    };

    // Directing credits (where job is Director)
    const directedList = toUniqueMediaItems(
      (data.combined_credits?.crew || []).filter((c) => c.job === "Director")
    );
    // Cast / Acting credits
    const castList = toUniqueMediaItems(data.combined_credits?.cast || []);

    return {
      id: data.id,
      name: data.name,
      biography: data.biography,
      birthday: data.birthday,
      placeOfBirth: data.place_of_birth,
      profilePath: data.profile_path ? `https://image.tmdb.org/t/p/h632${data.profile_path}` : null,
      knownForDepartment: data.known_for_department,
      isDirector,
      directed: directedList,
      cast: castList,
    };
  }

  async searchPerson(query: string, page = 1) {
    const data = await this.fetchFromTMDB<{
      results: any[];
      total_results: number;
      page: number;
      total_pages: number;
    }>("/search/person", { query, page, include_adult: false });

    if (!data?.results) return [];

    return data.results
      .filter((p) => p.profile_path)
      .map((p) => {
        const isDirector = p.known_for_department === "Directing";
        const knownForTitles = (p.known_for || [])
          .map((k: any) => k.title || k.name)
          .filter(Boolean)
          .slice(0, 3)
          .join(", ");

        return {
          id: `star-${p.id}`,
          tmdbId: p.id,
          name: p.name,
          role: isDirector ? ("FROM" as const) : ("FEATURING" as const),
          type: isDirector ? ("director" as const) : ("actor" as const),
          knownFor: knownForTitles || p.known_for_department || "Cinema",
          image: `https://image.tmdb.org/t/p/w500${p.profile_path}`,
          searchQuery: p.name,
        };
      });
  }

  async getPopularPersons(page = 1) {
    const data = await this.fetchFromTMDB<{
      results: any[];
      total_results: number;
      page: number;
      total_pages: number;
    }>("/person/popular", { page });

    if (!data?.results) return [];

    return data.results
      .filter((p) => p.profile_path)
      .map((p) => {
        const isDirector = p.known_for_department === "Directing";
        const knownForTitles = (p.known_for || [])
          .map((k: any) => k.title || k.name)
          .filter(Boolean)
          .slice(0, 3)
          .join(", ");

        return {
          id: `star-${p.id}`,
          tmdbId: p.id,
          name: p.name,
          role: isDirector ? ("FROM" as const) : ("FEATURING" as const),
          type: isDirector ? ("director" as const) : ("actor" as const),
          knownFor: knownForTitles || p.known_for_department || "Cinema",
          image: `https://image.tmdb.org/t/p/w500${p.profile_path}`,
          searchQuery: p.name,
        };
      });
  }
  async getTop25Movies(window: "daily" | "weekly" | "monthly" | "all-time" = "daily"): Promise<MediaItem[]> {
    try {
      let results: TMDBMovieRaw[] = [];
      if (window === "daily") {
        const [p1, p2] = await Promise.all([
          this.fetchFromTMDB<{ results: TMDBMovieRaw[] }>("/trending/movie/day", { page: 1 }),
          this.fetchFromTMDB<{ results: TMDBMovieRaw[] }>("/trending/movie/day", { page: 2 }),
        ]);
        results = [...(p1?.results || []), ...(p2?.results || [])];
      } else if (window === "weekly") {
        const [p1, p2] = await Promise.all([
          this.fetchFromTMDB<{ results: TMDBMovieRaw[] }>("/trending/movie/week", { page: 1 }),
          this.fetchFromTMDB<{ results: TMDBMovieRaw[] }>("/trending/movie/week", { page: 2 }),
        ]);
        results = [...(p1?.results || []), ...(p2?.results || [])];
      } else if (window === "monthly") {
        const oneMonthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
        const [p1, p2] = await Promise.all([
          this.fetchFromTMDB<{ results: TMDBMovieRaw[] }>("/discover/movie", {
            sort_by: "popularity.desc",
            "primary_release_date.gte": oneMonthAgo,
            page: 1,
          }),
          this.fetchFromTMDB<{ results: TMDBMovieRaw[] }>("/discover/movie", {
            sort_by: "popularity.desc",
            "primary_release_date.gte": oneMonthAgo,
            page: 2,
          }),
        ]);
        results = [...(p1?.results || []), ...(p2?.results || [])];
      } else {
        // all-time top rated
        const [p1, p2] = await Promise.all([
          this.fetchFromTMDB<{ results: TMDBMovieRaw[] }>("/movie/top_rated", { page: 1 }),
          this.fetchFromTMDB<{ results: TMDBMovieRaw[] }>("/movie/top_rated", { page: 2 }),
        ]);
        results = [...(p1?.results || []), ...(p2?.results || [])];
      }

      return results.slice(0, 25).map(mapTMDBMovieToMediaItem);
    } catch {
      return [];
    }
  }

  async getTop25Dramas(window: "daily" | "weekly" | "monthly" | "all-time" = "daily"): Promise<MediaItem[]> {
    try {
      let results: TMDBTVRaw[] = [];
      if (window === "daily") {
        const [p1, p2] = await Promise.all([
          this.fetchFromTMDB<{ results: TMDBTVRaw[] }>("/trending/tv/day", { page: 1 }),
          this.fetchFromTMDB<{ results: TMDBTVRaw[] }>("/trending/tv/day", { page: 2 }),
        ]);
        results = [...(p1?.results || []), ...(p2?.results || [])];
      } else if (window === "weekly") {
        const [p1, p2] = await Promise.all([
          this.fetchFromTMDB<{ results: TMDBTVRaw[] }>("/trending/tv/week", { page: 1 }),
          this.fetchFromTMDB<{ results: TMDBTVRaw[] }>("/trending/tv/week", { page: 2 }),
        ]);
        results = [...(p1?.results || []), ...(p2?.results || [])];
      } else if (window === "monthly") {
        const [p1, p2] = await Promise.all([
          this.fetchFromTMDB<{ results: TMDBTVRaw[] }>("/discover/tv", {
            sort_by: "popularity.desc",
            with_genres: "18", // Drama
            page: 1,
          }),
          this.fetchFromTMDB<{ results: TMDBTVRaw[] }>("/discover/tv", {
            sort_by: "popularity.desc",
            with_genres: "18",
            page: 2,
          }),
        ]);
        results = [...(p1?.results || []), ...(p2?.results || [])];
      } else {
        // all-time top rated drama
        const [p1, p2] = await Promise.all([
          this.fetchFromTMDB<{ results: TMDBTVRaw[] }>("/discover/tv", {
            sort_by: "vote_average.desc",
            "vote_count.gte": 250,
            with_genres: "18",
            page: 1,
          }),
          this.fetchFromTMDB<{ results: TMDBTVRaw[] }>("/discover/tv", {
            sort_by: "vote_average.desc",
            "vote_count.gte": 250,
            with_genres: "18",
            page: 2,
          }),
        ]);
        results = [...(p1?.results || []), ...(p2?.results || [])];
      }

      return results.slice(0, 25).map(mapTMDBTVToMediaItem);
    } catch {
      return [];
    }
  }

  async getUpcomingMovies(): Promise<MediaItem[]> {
    try {
      const today = new Date().toISOString().split("T")[0];
      const data = await this.fetchFromTMDB<{ results: TMDBMovieRaw[] }>("/discover/movie", {
        sort_by: "popularity.desc",
        "primary_release_date.gte": today,
        page: 1,
      });
      if (data?.results?.length) {
        return data.results.slice(0, 20).map(mapTMDBMovieToMediaItem);
      }
      const upcoming = await this.fetchFromTMDB<{ results: TMDBMovieRaw[] }>("/movie/upcoming", { page: 1 });
      return (upcoming?.results || []).slice(0, 20).map(mapTMDBMovieToMediaItem);
    } catch {
      return [];
    }
  }

  async getUpcomingTV(isDrama = false): Promise<MediaItem[]> {
    try {
      const today = new Date().toISOString().split("T")[0];
      const params: Record<string, string | number | boolean> = {
        sort_by: "popularity.desc",
        "first_air_date.gte": today,
        page: 1,
      };
      if (isDrama) {
        params.with_genres = "18";
      }
      const data = await this.fetchFromTMDB<{ results: TMDBTVRaw[] }>("/discover/tv", params);
      return (data?.results || []).slice(0, 20).map(mapTMDBTVToMediaItem);
    } catch {
      return [];
    }
  }
}

export const tmdbClient = new TMDBClient();
