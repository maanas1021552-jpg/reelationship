import { movieById, searchMovies, usesTmdb } from "./tmdb.ts";
import { searchWikidataMovies, wikidataMovieById } from "./wikidata-movies.ts";

export { usesTmdb };

export function searchCatalog(query: string, year?: string) {
  return usesTmdb() ? searchMovies(query, year) : searchWikidataMovies(query, year);
}

export function catalogMovieById(id: number) {
  return usesTmdb() ? movieById(id) : wikidataMovieById(id);
}
