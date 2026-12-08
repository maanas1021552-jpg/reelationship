import assert from "node:assert/strict";
import test from "node:test";
import { sharedGenreScenes } from "../src/lib/compatibility/genre-scenes.ts";

test("the scene reel supports 26 unique animations", () => {
  const genres = ["Science fiction", "Romance", "Action", "Horror", "Comedy", "Adventure", "Mystery", "Animation", "Drama"];
  const scenes = sharedGenreScenes(genres);
  assert.equal(scenes.length, 26);
  assert.equal(new Set(scenes.map(({ id }) => id)).size, 26);
});

test("shared genres alternate and aliases do not duplicate scenes", () => {
  assert.deepEqual(sharedGenreScenes(["Sci-fi", "Romance", "Science fiction"]).map(({ id }) => id), [
    "space-pair", "notebook-house", "time-car", "train-platform", "ring-gate", "rooftop-dance",
  ]);
  assert.equal(sharedGenreScenes(["Action"])[0].id, "hammer-stand");
  assert.deepEqual(sharedGenreScenes(["Unmapped genre", "constructor"]), []);
  assert.deepEqual(sharedGenreScenes([]), []);
});
