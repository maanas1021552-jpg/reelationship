import type { Choice } from "../../onboarding/types";

import { MovieApiError, movieFeatures, tmdb } from "@/lib/tmdb";
import { catalogMovieById, searchCatalog, usesTmdb } from "@/lib/movie-catalog";
import { catalogGenres, wikidataCredits, wikidataMovieByLetterboxdSlug } from "@/lib/wikidata-movies";
import { matchFavorite, parsePastedFavorites } from "@/lib/letterboxd-import";
import type { FilmReference } from "@/lib/ratings-taste";

type CreditData = {
  cast: { credit_id: string; character: string }[];
  crew: (Choice & { job: string })[];
};

function readFilmReferences(input: string): FilmReference[] | null {
  if (input.length > 4000) return null;
  try {
    const films: unknown = JSON.parse(input);
    if (!Array.isArray(films) || films.length < 1 || films.length > 6) return null;
    if (films.some((film) => typeof film?.title !== "string" || !film.title.trim() ||
      film.title.length > 100 || typeof film.year !== "string" || !/^\d{4}$/.test(film.year))) return null;
    return films.map(({ title, year }) => ({ title: title.trim(), year }));
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const mode = params.get("mode") ?? "search";

  try {
    if (mode === "taste-metadata") {
      const films = readFilmReferences(params.get("films") ?? "");
      if (!films) return Response.json({ error: "Choose up to six films with a title and year." }, { status: 400 });
      if (!usesTmdb()) return Response.json({ error: "Taste analysis needs TMDB to look up cast and genres." }, { status: 503 });

      const results = await Promise.allSettled(films.map(async (film) => {
        const movie = matchFavorite(film, await searchCatalog(film.title, film.year));
        return movie ? movieFeatures(movie.id) : null;
      }));
      const failures = results.filter((result) => result.status === "rejected");
      if (failures.length === results.length) throw failures[0].reason;
      return Response.json({
        films: results.map((result) => result.status === "fulfilled" ? result.value : null),
        unavailable: failures.length,
      });
    }

    if (mode === "artwork") {
      const ids = (params.get("ids") ?? "").split(",").map(Number);
      if (ids.length > 4 || ids.some((id) => !Number.isSafeInteger(id) || id < 1)) {
        return Response.json({ error: "Choose up to four valid movie IDs." }, { status: 400 });
      }
      const movies = await Promise.allSettled([...new Set(ids)].map(catalogMovieById));
      return Response.json({ movies: movies.flatMap((result) => result.status === "fulfilled" && result.value ? [result.value] : []) });
    }

    if (mode === "letterboxd-export") {
      const input = params.get("films") ?? "";
      let films: unknown;
      try { films = input.length <= 2000 ? JSON.parse(input) : null; } catch { films = null; }
      if (!Array.isArray(films) || films.length < 1 || films.length > 4) {
        return Response.json({ error: "Choose an export with up to four pinned favorites." }, { status: 400 });
      }
      const selections = await Promise.all(films.map(async (film, index) => {
        if (typeof film?.slug === "string" && /^[a-z0-9_-]{1,150}$/.test(film.slug)) {
          const linked = await wikidataMovieByLetterboxdSlug(film.slug);
          const movie = linked && usesTmdb() ? await catalogMovieById(linked.id) ?? linked : linked;
          return { title: movie?.title ?? `Favorite #${index + 1}`, year: movie?.year ?? "", movie };
        }
        if (typeof film?.title === "string" && film.title.length <= 100 && film.title.trim() &&
            typeof film.year === "string" && /^\d{4}$/.test(film.year)) {
          const favorite = { title: film.title.trim(), year: film.year };
          return { ...favorite, movie: matchFavorite(favorite, await searchCatalog(favorite.title, favorite.year)) };
        }
        return { title: `Favorite #${index + 1}`, year: "", movie: null };
      }));
      return Response.json({ selections });
    }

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
