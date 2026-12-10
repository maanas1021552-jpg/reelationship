import { movieById, searchMovies } from "./tmdb.ts";
import { searchWikidataMovies, wikidataMovieById } from "./wikidata-movies.ts";

export function usesTmdb() {
  return Boolean(process.env.TMDB_READ_ACCESS_TOKEN?.trim());
}

export function searchCatalog(query: string, year?: string) {
  return usesTmdb() ? searchMovies(query, year) : searchWikidataMovies(query, year);
}

export function catalogMovieById(id: number) {
  return usesTmdb() ? movieById(id) : wikidataMovieById(id);
}
