import type { Choice } from "../../onboarding/types";

import { MovieApiError, searchMovies, tmdb } from "@/lib/tmdb";

type CreditData = {
  cast: { credit_id: string; character: string }[];
  crew: (Choice & { job: string })[];
};

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const mode = params.get("mode") ?? "search";

  try {
    if (mode === "genres") {
      return Response.json(await tmdb<{ genres: Choice[] }>("genre/movie/list?language=en", 86400));
    }

    if (mode === "credits") {
      const id = Number(params.get("id"));
      if (!Number.isSafeInteger(id) || id < 1) {
        return Response.json({ error: "Choose a valid movie." }, { status: 400 });
      }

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

    return Response.json({ movies: await searchMovies(query) });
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
