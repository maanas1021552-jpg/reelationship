import type { Taste } from "./score.ts";

export const samples = [
  {
    id: "maya", name: "Maya",
    taste: {
      movies: [
        { id: "friday", title: "His Girl Friday" }, { id: "general", title: "The General" },
        { id: "night", title: "Night of the Living Dead" }, { id: "kid", title: "The Kid" },
      ],
      genres: [{ id: "comedy", name: "Comedy" }, { id: "romance", name: "Romance" }, { id: "horror", name: "Horror" }],
      directors: [{ id: "hawks", name: "Howard Hawks" }, { id: "keaton", name: "Buster Keaton" }],
      characters: [{ id: "hildy", name: "Hildy Johnson" }],
    },
  },
  {
    id: "jordan", name: "Jordan",
    taste: {
      movies: [
        { id: "friday", title: "His Girl Friday" }, { id: "baby", title: "Bringing Up Baby" },
        { id: "general", title: "The General" }, { id: "shop", title: "The Shop Around the Corner" },
      ],
      genres: [{ id: "romance", name: "Romance" }, { id: "comedy", name: "Comedy" }],
      directors: [{ id: "hawks", name: "Howard Hawks" }, { id: "lubitsch", name: "Ernst Lubitsch" }],
      characters: [{ id: "hildy", name: "Hildy Johnson" }],
    },
  },
  {
    id: "sam", name: "Sam",
    taste: {
      movies: [
        { id: "alien", title: "Alien" }, { id: "night", title: "Night of the Living Dead" },
        { id: "thing", title: "The Thing" }, { id: "friday", title: "His Girl Friday" },
      ],
      genres: [{ id: "horror", name: "Horror" }, { id: "scifi", name: "Science fiction" }],
      directors: [{ id: "romero", name: "George A. Romero" }],
      characters: [],
    },
  },
  {
    id: "lee", name: "Lee",
    taste: {
      movies: [
        { id: "general", title: "The General" }, { id: "kid", title: "The Kid" },
        { id: "sherlock", title: "Sherlock Jr." }, { id: "city", title: "City Lights" },
      ],
      genres: [{ id: "comedy", name: "Comedy" }, { id: "romance", name: "Romance" }],
      directors: [{ id: "keaton", name: "Buster Keaton" }, { id: "chaplin", name: "Charlie Chaplin" }],
      characters: [],
    },
  },
] satisfies { id: string; name: string; taste: Taste }[];
