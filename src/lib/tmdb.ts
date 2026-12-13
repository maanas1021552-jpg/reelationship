import type { Choice, Movie } from "../app/onboarding/types";
import type { FilmFeatures } from "./ratings-taste";

type TmdbMovie = {
  id: number;
  title: string;
  release_date?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  original_language?: string;
  adult?: boolean;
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

export function usesTmdb() {
  return Boolean(process.env.TMDB_READ_ACCESS_TOKEN?.trim() || process.env.TMDB_API_KEY?.trim());
}

export async function tmdb<T>(path: string, revalidate: number): Promise<T> {
  const token = process.env.TMDB_READ_ACCESS_TOKEN?.trim();
  const key = process.env.TMDB_API_KEY?.trim();
  if (!token && !key) throw new MovieApiError(503, "Movie search needs TMDB credentials. See the setup steps in the README.");
  const url = new URL(`https://api.themoviedb.org/3/${path}`);
  if (!token && key) url.searchParams.set("api_key", key);

  const response = await fetch(url.toString(), {
    headers: token ? { Authorization: `Bearer ${token}`, Accept: "application/json" } : { Accept: "application/json" },
    next: { revalidate },
    signal: AbortSignal.timeout(8000),
  });

  if (response.status === 429) {
    throw new MovieApiError(429, "TMDB is receiving too many requests. Wait a moment and try again.", response.headers.get("Retry-After") ?? "30");
  }
  if (response.status === 401 || response.status === 403) {
    throw new MovieApiError(503, "TMDB rejected the configured credentials.");
  }
  if (response.status === 404) throw new MovieApiError(404, "TMDB could not find this film.");
  if (!response.ok) throw new MovieApiError(502, "TMDB could not load these results. Try again.");
  return response.json();
}

function toMovie({ id, title, release_date, poster_path, backdrop_path, original_language }: TmdbMovie): Movie {
  return {
    id,
    title,
    year: release_date?.slice(0, 4) ?? "",
    poster: poster_path,
    backdrop: backdrop_path ?? null,
    originalHindi: original_language === "hi",
  };
}

export async function movieById(id: number): Promise<Movie | null> {
  try {
    const film = await tmdb<TmdbMovie>(`movie/${id}?language=en-US`, 86400);
    return film.id === id && !film.adult ? toMovie(film) : null;
  } catch (error) {
    if (error instanceof MovieApiError && error.status === 404) return null;
    throw error;
  }
}

export async function searchMovies(query: string, year?: string): Promise<Movie[]> {
  const search = new URLSearchParams({ query, include_adult: "false", language: "en-US" });
  if (year) search.set("year", year);
  const { results } = await tmdb<{ results: TmdbMovie[] }>(`search/movie?${search}`, 3600);
  return results.map(toMovie);
}

export async function movieFeatures(id: number): Promise<FilmFeatures | null> {
  const film = await tmdb<TmdbMovie & {
    genres: Choice[];
    credits?: { cast: (Choice & { order: number })[] };
  }>(`movie/${id}?language=en-US&append_to_response=credits`, 86400);
  if (film.id !== id || film.adult) return null;
  const cast = [...(film.credits?.cast ?? [])].sort((a, b) => a.order - b.order);
  return {
    id,
    genres: film.genres,
    actors: cast.slice(0, 8).map(({ id, name }) => ({ id, name })),
  };
}
