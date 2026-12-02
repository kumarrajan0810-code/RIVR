"use client";

import { CatalogBrowsePage } from "@/components/media/CatalogBrowsePage";
import { MOCK_MOVIES, GENRES } from "@/providers/mock/data";

const MOVIE_GENRE_NAMES = GENRES.filter((g) =>
  ["28", "12", "16", "35", "80", "18", "14", "27", "878", "53"].includes(g.id)
).map((g) => g.name);

export default function MoviesPage() {
  return (
    <CatalogBrowsePage
      title="All movies"
      discoverType="movie"
      genres={MOVIE_GENRE_NAMES}
      initialItems={MOCK_MOVIES}
    />
  );
}
