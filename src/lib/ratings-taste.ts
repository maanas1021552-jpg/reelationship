import type { Choice } from "../app/onboarding/types";

export type FilmReference = { title: string; year: string };
export type RatedFilm = FilmReference & { rating: number; date: string };
export type FilmFeatures = {
  id: number;
  genres: Choice[];
  actors: Choice[];
};

type RatedFeatures = RatedFilm & FilmFeatures;

type Preference = Choice & { score: number; favoriteCount: number; examples: string[] };

export function sampleRatings(ratings: RatedFilm[]) {
  const byRecency = [...ratings].sort((a, b) => b.date.localeCompare(a.date));
  const favorites = byRecency.filter(({ rating }) => rating >= 4)
    .sort((a, b) => b.rating - a.rating).slice(0, 12);
  const comparison = byRecency.filter(({ rating }) => rating < 4).slice(0, 6);
  return [...favorites, ...comparison];
}

function rank(films: RatedFeatures[], feature: "genres" | "actors", minimum: number): Preference[] {
  const evidence = new Map<number, Preference & { weight: number }>();
  for (const film of films) {
    if (film.rating >= 4 && film.rating < minimum) continue;
    const seen = new Set<number>();
    for (const [position, { id, name }] of film[feature].entries()) {
      if (seen.has(id)) continue;
      seen.add(id);
      const weight = feature === "actors" ? 1 / (1 + position / 3) : 1;
      const entry = evidence.get(id) ?? { id, name, score: 0, weight: 0, favoriteCount: 0, examples: [] };
      entry.score += (film.rating - 3.5) * weight;
      entry.weight += weight;
      if (film.rating >= minimum) {
        entry.favoriteCount++;
        if (entry.examples.length < 3) entry.examples.push(film.title);
      }
      evidence.set(id, entry);
    }
  }

  return [...evidence.values()]
    .filter(({ score, favoriteCount }) => score > 0 && favoriteCount > 0)
    .map(({ weight, score, ...preference }) => ({ ...preference, score: score / (2 + weight) }))
    .sort((a, b) => b.score - a.score || b.favoriteCount - a.favoriteCount || a.name.localeCompare(b.name));
}

export function inferTaste(films: RatedFeatures[], minimum = 4) {
  const byFilm = new Map<number, RatedFeatures>();
  for (const film of films) {
    const previous = byFilm.get(film.id);
    if (!previous || film.date > previous.date) byFilm.set(film.id, film);
  }
  const distinct = [...byFilm.values()];
  return {
    matched: distinct.length,
    favorites: distinct.filter(({ rating }) => rating >= minimum).length,
    genres: rank(distinct, "genres", minimum).slice(0, 5),
    actors: rank(distinct, "actors", minimum).slice(0, 5),
  };
}
