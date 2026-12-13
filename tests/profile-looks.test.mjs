import assert from "node:assert/strict";
import test from "node:test";
import { chartFilmLooks } from "../src/lib/profile-film-looks.ts";
import { chooseProfileLook, needsProfileBackdrop, profileLooks } from "../src/lib/profile-looks.ts";

function movie(id, title, originalHindi = false) {
  return { id, title, year: "", poster: null, originalHindi };
}

test("each of the 200 chart films has a distinct, stable cue", () => {
  assert.equal(chartFilmLooks.length, 200);
  const movies = chartFilmLooks.map(([id]) => movie(id, String(id)));
  const looks = profileLooks(movies, []);
  assert.equal(new Set(looks.map(({ key }) => key)).size, 200);
  assert.equal(new Set(looks.map(({ technique, frame, accent, duration, tilt }) =>
    [technique, frame, accent, duration, tilt].join(","))).size, 200);
  assert.equal(new Set(looks.map(({ technique }) => technique)).size, 9);
  assert.equal(new Set(looks.map(({ backdrop }) => backdrop)).size, 200);
  assert.ok(looks.every(({ backdrop }) => /^\/[\w-]+\.jpg$/.test(backdrop)));
  assert.deepEqual(profileLooks(movies, []), looks);
});

test("top films, notable directors, and Hindi-language favorites resolve without title matching", () => {
  const looks = profileLooks([
    movie(603, "The Matrix"),
    movie(157336, "Interstellar"),
    movie(12259, "Sholay"),
    movie(7777, "Another Hindi-language film", true),
    movie(6789, "Unknown film"),
  ], [{ id: 5655, name: "Wes Anderson" }, { id: 6789, name: "Unknown director" }]);
  assert.deepEqual(looks.map(({ key, technique }) => [key, technique]), [
    ["movie:603", "scan"],
    ["movie:157336", "orbit"],
    ["movie:12259", "curtain"],
    ["movie:7777", "curtain"],
    ["director:5655", "fold"],
  ]);
  assert.equal(looks[4].backdrop, profileLooks([movie(120467, "The Grand Budapest Hotel")], [])[0].backdrop);
});

test("other Hindi-language films use valid catalog backdrops and keep a texture fallback", () => {
  const hindi = movie(7777, "Another Hindi-language film", true);
  assert.ok(needsProfileBackdrop(hindi));
  assert.equal(profileLooks([hindi], [])[0].backdrop, undefined);
  assert.equal(profileLooks([{ ...hindi, backdrop: 'https://external.example/art.jpg' }], [])[0].backdrop, undefined);
  assert.equal(profileLooks([{ ...hindi, backdrop: "/valid.jpg" }], [])[0].backdrop, "/valid.jpg");
  assert.equal(needsProfileBackdrop({ ...hindi, backdrop: null }), false);
  assert.equal(needsProfileBackdrop(movie(12259, "Sholay")), false);
});

test("new choices take focus and removed choices fall back to an available look", () => {
  const movies = [movie(603, "The Matrix"), movie(157336, "Interstellar")];
  const director = { id: 525, name: "Christopher Nolan" };
  const looks = profileLooks(movies, [director]);
  const keys = looks.map(({ key }) => key);
  assert.equal(chooseProfileLook(looks, [], undefined), "movie:603");
  assert.equal(chooseProfileLook(looks, keys.slice(0, 1), "movie:603"), "movie:157336");
  assert.equal(chooseProfileLook(looks, keys.slice(0, 2), "movie:603"), "director:525");
  assert.equal(chooseProfileLook(profileLooks(movies, []), keys, "director:525"), "movie:603");
  assert.equal(chooseProfileLook(looks, keys, "movie:157336"), "movie:157336");
  assert.equal(chooseProfileLook([], keys, "movie:157336"), undefined);
});
