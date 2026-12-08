import type { Movie } from "../app/onboarding/types";

type Favorite = { title: string; year: string };

export function letterboxdUsername(input: string): string | null {
  const raw = input.trim();
  if (/^@?[a-z0-9_]{2,32}$/i.test(raw)) return raw.replace(/^@/, "").toLowerCase();

  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || !["letterboxd.com", "www.letterboxd.com"].includes(url.hostname)
      || url.port || url.username || url.password) return null;
    return /^\/([a-z0-9_]{2,32})\/?$/i.exec(url.pathname)?.[1].toLowerCase() ?? null;
  } catch {
    return null;
  }
}

export function readFavorites(payload: unknown): (Favorite & { lid: string })[] {
  if (!payload || typeof payload !== "object" || !("favoriteFilmProductions" in payload)
    || !Array.isArray(payload.favoriteFilmProductions)) return [];

  return payload.favoriteFilmProductions.slice(0, 4).flatMap((entry) => {
    const film = entry?.production;
    if (typeof film?.id !== "string" || !/^[a-z0-9]+$/i.test(film.id)) return [];
    return [{
      lid: film.id,
      title: typeof film.name === "string" ? film.name.trim() : "",
      year: Number.isInteger(film.releaseYear) ? String(film.releaseYear) : "",
    }];
  });
}

function normalizedTitle(title: string) {
  return title.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function matchFavorite(favorite: Favorite, results: Movie[]): Movie | null {
  if (!favorite.year) return null;
  const title = normalizedTitle(favorite.title);
  const exact = results.filter((movie) => movie.year === favorite.year && normalizedTitle(movie.title) === title);
  return exact.length === 1 ? exact[0] : null;
}
