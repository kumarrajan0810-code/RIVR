"use client";

import { CatalogBrowsePage } from "@/components/media/CatalogBrowsePage";
import { MOCK_SERIES, GENRES } from "@/providers/mock/data";

const TV_GENRE_NAMES = GENRES.filter((g) =>
  ["18", "80", "10765", "9648", "35", "10759", "16", "99"].includes(g.id)
).map((g) => g.name);

export default function TVShowsPage() {
  return (
    <CatalogBrowsePage
      title="All TV shows"
      discoverType="series"
      genres={TV_GENRE_NAMES}
      initialItems={MOCK_SERIES}
    />
  );
}
