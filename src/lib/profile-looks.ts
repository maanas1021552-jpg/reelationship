import type { Choice, Movie } from "../app/onboarding/types";
import { isBollywoodMovie } from "./bollywood.ts";
import { filmBackdrops } from "./profile-backdrops.ts";
import { chartFilmLooks } from "./profile-film-looks.ts";

const palettes = {
  bronze: ["#342419", "#efc087"],
  carmine: ["#471c25", "#ffa0a0"],
  forest: ["#192c23", "#c3d990"],
  gold: ["#382720", "#ffcf70"],
  ice: ["#192a36", "#ade9ef"],
  jade: ["#15342e", "#a0dfc2"],
  lichen: ["#222b20", "#d0e09b"],
  phosphor: ["#13281c", "#88efae"],
  pink: ["#44263a", "#ffb9d3"],
  plum: ["#46132f", "#ffc66a"],
  rain: ["#233345", "#b6d5f1"],
  rust: ["#422720", "#ffc095"],
  sand: ["#3b2c20", "#f4cf9a"],
  sepia: ["#362820", "#ead3a4"],
  silver: ["#25282e", "#e3e6ed"],
  sky: ["#1c3049", "#addbff"],
  space: ["#182136", "#d1e4ff"],
  steel: ["#202a38", "#abc4e5"],
  violet: ["#302346", "#d5b9ff"],
  voltage: ["#24314d", "#9de9fa"],
  wine: ["#361d28", "#f1b890"],
} as const;

type Technique = "curtain" | "fold" | "horizon" | "ink" | "iris" | "orbit" | "ribbon" | "scan" | "shutter";
type Preset = readonly [Technique, keyof typeof palettes];
type DirectorPreset = readonly [Preset, number];
type LookKey = `movie:${number}` | `director:${number}`;

export type ProfileLook = {
  key: LookKey;
  title: string;
  technique: Technique;
  frame: string;
  accent: string;
  duration: number;
  tilt: number;
  backdrop?: string;
  backdropPosition?: string;
};

const rankedMovies = new Map<number, Preset>(chartFilmLooks.map(([id, technique, palette]) => [id, [technique, palette]]));

const notableMovies = new Map<number, Preset>([
  [329865, ["ink", "ice"]],         // Arrival
  [78, ["scan", "violet"]],         // Blade Runner
  [335984, ["horizon", "rust"]],    // Blade Runner 2049
  [346698, ["fold", "pink"]],       // Barbie
  [578, ["horizon", "ice"]],        // Jaws
  [655, ["horizon", "carmine"]],    // Paris, Texas
  [1018, ["curtain", "wine"]],      // Mulholland Drive
  [284054, ["ribbon", "violet"]],   // Black Panther
]);

const notableDirectors = new Map<number, DirectorPreset>([
  [525, [["fold", "space"], 157336]],      // Christopher Nolan · Interstellar
  [5655, [["fold", "pink"], 120467]],     // Wes Anderson · The Grand Budapest Hotel
  [608, [["ink", "jade"], 129]],          // Hayao Miyazaki · Spirited Away
  [2636, [["iris", "silver"], 426]],      // Alfred Hitchcock · Vertigo
  [240, [["orbit", "silver"], 62]],       // Stanley Kubrick · 2001: A Space Odyssey
  [5026, [["ink", "silver"], 346]],       // Akira Kurosawa · Seven Samurai
  [5602, [["curtain", "wine"], 1018]],     // David Lynch · Mulholland Drive
  [1769, [["ribbon", "pink"], 153]],      // Sofia Coppola · Lost in Translation
  [137427, [["horizon", "sand"], 693134]], // Denis Villeneuve · Dune: Part Two
  [21684, [["fold", "lichen"], 496243]],  // Bong Joon Ho · Parasite
  [45400, [["fold", "carmine"], 346698]],  // Greta Gerwig · Barbie
  [12453, [["scan", "carmine"], 843]],     // Wong Kar-wai · In the Mood for Love
  [12160, [["iris", "sepia"], 5801]],      // Satyajit Ray · Pather Panchali
  [9340, [["scan", "phosphor"], 603]],     // Lana Wachowski · The Matrix
  [9339, [["scan", "phosphor"], 603]],     // Lilly Wachowski · The Matrix
  [1032, [["curtain", "carmine"], 769]],   // Martin Scorsese · GoodFellas
  [488, [["iris", "sky"], 578]],          // Steven Spielberg · Jaws
]);

const backdropPositions: Partial<Record<number, string>> = {
  129: "72% 45%",
  238: "68% 40%",
  603: "67% 48%",
  843: "73% 43%",
  12259: "66% 42%",
  120467: "53% 47%",
  157336: "71% 45%",
  346698: "73% 54%",
  693134: "69% 46%",
};

function safeBackdropPath(path: string | null | undefined) {
  return typeof path === "string" && /^\/[\w-]{1,200}\.(?:jpe?g|png|webp)$/i.test(path) ? path : undefined;
}

export function needsProfileBackdrop(movie: Movie) {
  return movie.backdrop === undefined && !filmBackdrops[movie.id] && isBollywoodMovie(movie);
}

function makeLook(
  kind: "movie" | "director", id: number, title: string, [technique, palette]: Preset,
  backdropFilmId: number, alternateBackdrop?: string | null,
): ProfileLook {
  const [frame, accent] = palettes[palette];
  const seed = kind === "director" ? id + 1000 : id;
  return {
    key: `${kind}:${id}`,
    title,
    technique,
    frame,
    accent,
    duration: (technique === "curtain" ? 625 : 480) + ((seed * 73) % 151),
    tilt: ((seed * 137.508) % 360) / 10 - 18,
    backdrop: filmBackdrops[backdropFilmId] ?? safeBackdropPath(alternateBackdrop),
    backdropPosition: backdropPositions[backdropFilmId],
  };
}

export function profileLooks(movies: readonly Movie[], directors: readonly Choice[]) {
  const filmLooks = movies.flatMap((movie) => {
    const preset = rankedMovies.get(movie.id) ?? notableMovies.get(movie.id);
    if (preset) return [makeLook("movie", movie.id, movie.title, preset, movie.id, movie.backdrop)];
    return isBollywoodMovie(movie)
      ? [makeLook("movie", movie.id, movie.title, ["curtain", "plum"], movie.id, movie.backdrop)]
      : [];
  });
  const directorLooks = directors.flatMap(({ id, name }) => {
    const director = notableDirectors.get(id);
    return director ? [makeLook("director", id, name, ...director)] : [];
  });
  return [...filmLooks, ...directorLooks];
}

export function chooseProfileLook(looks: readonly ProfileLook[], previousKeys: readonly LookKey[], activeKey?: LookKey) {
  return (looks.find(({ key }) => !previousKeys.includes(key)) ?? looks.find(({ key }) => key === activeKey) ?? looks[0])?.key;
}
