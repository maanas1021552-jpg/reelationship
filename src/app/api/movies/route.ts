import type { Choice } from "../../onboarding/types";

type SearchData = {
  results: { id: number; title: string; release_date?: string; poster_path: string | null }[];
};

type CreditData = {
  cast: { credit_id: string; character: string }[];
  crew: (Choice & { job: string })[];
};

class MovieApiError extends Error {
  constructor(public status: number, message: string, public retryAfter?: string) {
    super(message);
  }
}

async function tmdb<T>(path: string, revalidate: number): Promise<T> {
  const token = process.env.TMDB_READ_ACCESS_TOKEN?.trim();
  if (!token) throw new MovieApiError(503, "Movie search needs a TMDB read access token. See the setup steps in the README.");

  const response = await fetch(`https://api.themoviedb.org/3/${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    next: { revalidate },
    signal: AbortSignal.timeout(8000),
  });

  if (response.status === 429) {
    throw new MovieApiError(429, "TMDB is receiving too many requests. Wait a moment and try again.", response.headers.get("Retry-After") ?? "30");
  }
  if (response.status === 401 || response.status === 403) {
    throw new MovieApiError(503, "TMDB rejected the configured read access token.");
  }
  if (!response.ok) throw new MovieApiError(502, "TMDB could not load these results. Try again.");
  return response.json();
}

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

    const search = new URLSearchParams({ query, include_adult: "false", language: "en-US" });
    const { results } = await tmdb<SearchData>(`search/movie?${search}`, 3600);
    return Response.json({
      movies: results.map(({ id, title, release_date, poster_path }) => ({
        id,
        title,
        year: release_date?.slice(0, 4) ?? "",
        poster: poster_path,
      })),
    });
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
