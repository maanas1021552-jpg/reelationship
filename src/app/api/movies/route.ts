import type { Choice } from "../../onboarding/types";

import { MovieApiError, tmdb } from "@/lib/tmdb";
import { searchCatalog, usesTmdb } from "@/lib/movie-catalog";
import { catalogGenres, wikidataCredits } from "@/lib/wikidata-movies";
import { matchFavorite, parsePastedFavorites } from "@/lib/letterboxd-import";

type CreditData = {
  cast: { credit_id: string; character: string }[];
  crew: (Choice & { job: string })[];
};

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const mode = params.get("mode") ?? "search";

  try {
    if (mode === "favorites") {
      const input = params.get("titles") ?? "";
      const favorites = input.length <= 450 ? parsePastedFavorites(input) : null;
      if (!favorites) return Response.json({ error: "Enter one to four films, one per line, in the format Title (Year)." }, { status: 400 });
      const selections = await Promise.all(favorites.map(async (favorite) => ({
        ...favorite,
        movie: matchFavorite(favorite, await searchCatalog(favorite.title, favorite.year)),
      })));
      return Response.json({ selections });
    }

    if (mode === "genres") {
      return Response.json(usesTmdb() ? await tmdb<{ genres: Choice[] }>("genre/movie/list?language=en", 86400) : { genres: catalogGenres });
    }

    if (mode === "credits") {
      const id = Number(params.get("id"));
      if (!Number.isSafeInteger(id) || id < 1) {
        return Response.json({ error: "Choose a valid movie." }, { status: 400 });
      }

      if (!usesTmdb()) return Response.json(await wikidataCredits(id));

      const { cast, crew } = await tmdb<CreditData>(`movie/${id}/credits?language=en-US`, 86400);
      const directors = new Map(crew.filter(({ job }) => job === "Director").map(({ id, name }) => [id, { id, name }]));
      return Response.json({
        characters: cast.filter(({ character }) => character.trim()).map(({ credit_id, character }) => ({
          id: credit_id,
          name: character,
        })),
        directors: [...directors.values()],
      });
    }

    if (mode !== "search") {
      return Response.json({ error: "Unknown movie request." }, { status: 400 });
    }

    const query = params.get("q")?.trim() ?? "";
    if (!query || query.length > 100) {
      return Response.json({ error: "Enter a movie title up to 100 characters." }, { status: 400 });
    }

    return Response.json({ movies: await searchCatalog(query) });
  } catch (error) {
    if (error instanceof MovieApiError) {
      return Response.json({ error: error.message }, {
        status: error.status,
        headers: error.retryAfter ? { "Retry-After": error.retryAfter } : undefined,
      });
    }

    return Response.json({ error: "Movie data is temporarily unavailable. Try again." }, { status: 502 });
  }
}
