import type { Taste } from "./score.ts";

export const samples = [
  {
    id: "maya", name: "Maya",
    taste: {
      movies: [
        { id: 3085, title: "His Girl Friday" }, { id: 961, title: "The General" },
        { id: 10331, title: "Night of the Living Dead" }, { id: 10098, title: "The Kid" },
      ],
      genres: [{ id: 35, name: "Comedy" }, { id: 10749, name: "Romance" }, { id: 27, name: "Horror" }],
      directors: [{ id: 11435, name: "Howard Hawks" }, { id: 8635, name: "Buster Keaton" }],
      characters: [{ id: "hildy", name: "Hildy Johnson" }],
    },
  },
  {
    id: "jordan", name: "Jordan",
    taste: {
      movies: [
        { id: 3085, title: "His Girl Friday" }, { id: 900, title: "Bringing Up Baby" },
        { id: 961, title: "The General" }, { id: 20334, title: "The Shop Around the Corner" },
      ],
      genres: [{ id: 10749, name: "Romance" }, { id: 35, name: "Comedy" }],
      directors: [{ id: 11435, name: "Howard Hawks" }, { id: 2428, name: "Ernst Lubitsch" }],
      characters: [{ id: "hildy", name: "Hildy Johnson" }],
    },
  },
  {
    id: "sam", name: "Sam",
    taste: {
      movies: [
        { id: 348, title: "Alien" }, { id: 10331, title: "Night of the Living Dead" },
        { id: 1091, title: "The Thing" }, { id: 3085, title: "His Girl Friday" },
      ],
      genres: [{ id: 27, name: "Horror" }, { id: 878, name: "Science fiction" }],
      directors: [{ id: 14999, name: "George A. Romero" }],
      characters: [],
    },
  },
  {
    id: "lee", name: "Lee",
    taste: {
      movies: [
        { id: 961, title: "The General" }, { id: 10098, title: "The Kid" },
        { id: 992, title: "Sherlock Jr." }, { id: 901, title: "City Lights" },
      ],
      genres: [{ id: 35, name: "Comedy" }, { id: 10749, name: "Romance" }],
      directors: [{ id: 8635, name: "Buster Keaton" }, { id: 13848, name: "Charlie Chaplin" }],
      characters: [],
    },
  },
] satisfies { id: string; name: string; taste: Taste }[];
