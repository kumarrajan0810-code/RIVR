"use client";

import { CatalogBrowsePage } from "@/components/media/CatalogBrowsePage";
import { MOCK_ANIME } from "@/providers/mock/data";

const ANIME_GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Horror",
  "Mystery",
  "Psychological",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
  "Supernatural",
  "Thriller",
];

export default function AnimePage() {
  return (
    <CatalogBrowsePage
      title="All anime"
      discoverType="anime"
      genres={ANIME_GENRES}
      initialItems={MOCK_ANIME}
    />
  );
}
