import { NextRequest, NextResponse } from "next/server";
import { tmdbClient } from "@/providers/tmdb/client";
import { STAR_POWER_LIST, type StarPerson } from "@/lib/stars";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim();
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);

  try {
    if (query && query.length > 0) {
      // Live search across TMDB for any actor or director in the world
      const results = await tmdbClient.searchPerson(query, page);
      if (results.length > 0) {
        return NextResponse.json({
          stars: results,
          page,
          hasMore: results.length >= 16 && page < 10,
        });
      }
      if (page === 1) {
        const lower = query.toLowerCase();
        const localMatches = STAR_POWER_LIST.filter((s) =>
          s.name.toLowerCase().includes(lower)
        );
        return NextResponse.json({ stars: localMatches, page: 1, hasMore: false });
      }
      return NextResponse.json({ stars: [], page, hasMore: false });
    }

    // Paginated browsing:
    // Page 1 shows the curated featured Star Power icons so it loads fast without dumping everything at once;
    // Subsequent pages stream TMDB's popular actors/directors batch by batch via Load More.
    if (page === 1) {
      return NextResponse.json({
        stars: STAR_POWER_LIST,
        page: 1,
        hasMore: true,
      });
    }

    const tmdbPage = page - 1;
    const popular = await tmdbClient.getPopularPersons(tmdbPage);
    const curatedTmdbIds = new Set(STAR_POWER_LIST.map((s) => s.tmdbId));
    const uniqueStars = popular.filter(
      (p) => !curatedTmdbIds.has(p.tmdbId)
    ) as StarPerson[];

    return NextResponse.json({
      stars: uniqueStars,
      page,
      hasMore: popular.length >= 10 && page < 15,
    });
  } catch (err) {
    console.error("Error fetching stars:", err);
    return NextResponse.json({
      stars: page === 1 ? STAR_POWER_LIST : [],
      page,
      hasMore: false,
    });
  }
}
