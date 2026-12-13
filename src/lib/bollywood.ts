import type { Movie } from "../app/onboarding/types";

export const bollywoodFilms = [
  { id: 12259, title: "Sholay", year: "1975", poster: "/ya9bwgqA4eNl5bQ9QqS0jcmRoBS.jpg", originalHindi: true },
  { id: 19404, title: "Dilwale Dulhania Le Jayenge", year: "1995", poster: "/lfRkUr7DYdHldAqi3PwdQGBRBPM.jpg", originalHindi: true },
  { id: 8079, title: "Om Shanti Om", year: "2007", poster: "/oArsQTD4bPPMtRjqr03SO9W6phF.jpg", originalHindi: true },
  { id: 61202, title: "Zindagi Na Milegi Dobara", year: "2011", poster: "/hKO9O715wYxjkQSEv47giCYcyO8.jpg", originalHindi: true },
] satisfies readonly Movie[];

export function isBollywoodMovie(movie: Movie) {
  return movie.originalHindi === true || bollywoodFilms.some(({ id }) => id === movie.id);
}
