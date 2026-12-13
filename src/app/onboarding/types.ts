export type MovieArtwork = {
  src: string;
  source: string;
  credit: string;
  kind: "poster" | "logo";
};

export type Movie = {
  id: number;
  title: string;
  year: string;
  poster: string | null;
  backdrop?: string | null;
  originalHindi?: boolean;
  artwork?: MovieArtwork | null;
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
