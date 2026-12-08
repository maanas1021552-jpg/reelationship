const scenesByGenre = {
  "Science fiction": [
    ["space-pair", "Han and Leia aboard the Falcon"],
    ["time-car", "A time machine makes its getaway"],
    ["ring-gate", "A portal opens in deep space"],
  ],
  Romance: [
    ["notebook-house", "Noah waits outside the white house"],
    ["train-platform", "One last look from the train"],
    ["rooftop-dance", "A dance above the city"],
  ],
  Action: [
    ["hammer-stand", "Cap calls the hammer against Thanos"],
    ["roof-chase", "A rooftop escape"],
    ["bridge-jump", "The chase clears the bridge"],
  ],
  Horror: [
    ["door-shadow", "Something moves behind the door"],
    ["attic-light", "A light in the attic"],
    ["grave-fog", "Fog rolls over the cemetery"],
  ],
  Comedy: [
    ["pie", "A pie misses its mark"],
    ["banana", "A perfectly timed slip"],
    ["tophat", "The hat refuses to cooperate"],
  ],
  Adventure: [
    ["boulder", "The temple sends a boulder"],
    ["rope-bridge", "A leap across the ravine"],
    ["dragon", "A dragon crosses the mountains"],
  ],
  Mystery: [
    ["detective", "A clue comes into focus"],
    ["safe", "The last number clicks into place"],
    ["footprints", "Footsteps lead out of sight"],
  ],
  Animation: [
    ["paper-plane", "A paper plane finds an updraft"],
    ["lanterns", "Lanterns drift into the night"],
    ["toy-rocket", "A toy rocket makes liftoff"],
  ],
  Drama: [
    ["curtain", "A performer takes the stage"],
    ["letter", "A letter changes everything"],
  ],
} as const;

type Genre = keyof typeof scenesByGenre;
export type SceneId = (typeof scenesByGenre)[Genre][number][0];

const families: Record<string, Genre> = {
  "science fiction": "Science fiction", "sci fi": "Science fiction", scifi: "Science fiction",
  romance: "Romance", action: "Action", horror: "Horror", comedy: "Comedy",
  adventure: "Adventure", fantasy: "Adventure", western: "Adventure",
  mystery: "Mystery", thriller: "Mystery", crime: "Mystery",
  animation: "Animation", family: "Animation",
  drama: "Drama", music: "Drama", history: "Drama", documentary: "Drama", "tv movie": "Drama",
  war: "Action",
};

export function sharedGenreScenes(genres: readonly string[]) {
  const unique = new Map<SceneId, { id: SceneId; title: string; genre: string }>();
  const groups = genres.flatMap((genre) => {
    const family = families[genre.trim().toLowerCase().replace(/[-–—]+/g, " ").replace(/\s+/g, " ")];
    return Object.hasOwn(scenesByGenre, family) ? [{ genre, scenes: scenesByGenre[family] }] : [];
  });

  // Alternate between shared genres before showing another scene from the same genre.
  const longest = Math.max(0, ...groups.map(({ scenes }) => scenes.length));
  for (let index = 0; index < longest; index++) {
    for (const { genre, scenes } of groups) {
      const scene = scenes[index];
      if (scene && !unique.has(scene[0])) unique.set(scene[0], { id: scene[0], title: scene[1], genre });
    }
  }
  return [...unique.values()];
}
