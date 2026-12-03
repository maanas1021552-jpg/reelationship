export type Movie = {
  id: number;
  title: string;
  year: string;
  poster: string | null;
};

export type Choice = { id: number; name: string };
export type Character = { id: string; name: string };
export type Credits = { characters: Character[]; directors: Choice[] };

export type Profile = {
  movies: Movie[];
  genres: Choice[];
  characters: Character[];
  directors: Choice[];
  hotTake: string;
  movieNight: string;
};
