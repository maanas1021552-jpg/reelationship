import type { Movie } from "../app/onboarding/types";

type SearchData = {
  results: { id: number; title: string; release_date?: string; poster_path: string | null }[];
};

export class MovieApiError extends Error {
  readonly status: number;
  readonly retryAfter?: string;

  constructor(status: number, message: string, retryAfter?: string) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export async function tmdb<T>(path: string, revalidate: number): Promise<T> {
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

export async function searchMovies(query: string, year?: string): Promise<Movie[]> {
  const search = new URLSearchParams({ query, include_adult: "false", language: "en-US" });
  if (year) search.set("year", year);
  const { results } = await tmdb<SearchData>(`search/movie?${search}`, 3600);
  return results.map(({ id, title, release_date, poster_path }) => ({
    id,
    title,
    year: release_date?.slice(0, 4) ?? "",
    poster: poster_path,
  }));
}
