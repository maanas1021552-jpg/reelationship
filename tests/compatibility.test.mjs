import assert from "node:assert/strict";
import test from "node:test";
import { scoreTaste } from "../src/lib/compatibility/score.ts";
import { samples } from "../src/lib/compatibility/samples.ts";

const empty = { movies: [], genres: [], directors: [], characters: [] };
const movie = (id, title = String(id)) => ({ id, title });
const genre = (id) => ({ id, name: String(id) });
const [maya, jordan, sam, lee] = samples.map(({ taste }) => taste);

test("the overlap baseline averages the Jaccard coefficients", () => {
  const result = scoreTaste(maya, jordan, "overlap");
  assert.equal(result.score, (2 / 6 + 2 / 3) / 2);
  assert.equal(result.coverage, 1);
  assert.deepEqual(result.breakdown[0].shared, ["His Girl Friday", "The General"]);
});

test("the weighted score uses top-four positions and all comparable signals", () => {
  const result = scoreTaste(maya, jordan, "weighted");
  // The two shared favorites contribute 4 + min(3, 2) against a weighted union of 14.
  const expected = (55 * 6 / 14 + 25 * 2 / 3 + 12 / 3 + 8) / 100;
  assert.ok(Math.abs(result.score - expected) < 1e-12);
  assert.equal(result.coverage, 1);
  assert.equal(scoreTaste(jordan, maya, "weighted").score, result.score);
});

test("cold starts omit missing signals while known disagreement remains zero", () => {
  assert.equal(scoreTaste(empty, maya, "weighted").score, null);
  assert.equal(scoreTaste(empty, maya, "weighted").coverage, 0);
  const result = scoreTaste({ ...empty, genres: [genre(1)] }, { ...empty, genres: [genre(2)] }, "weighted");
  assert.equal(result.score, 0);
  assert.equal(result.coverage, 0.25);
});

test("duplicate IDs count once, and identical titles with different IDs remain distinct", () => {
  const left = { ...empty, movies: [movie(10, "Same Title"), movie(10), movie(20)] };
  const right = { ...empty, movies: [movie(11, "Same Title"), movie(20)] };
  assert.equal(scoreTaste(left, right, "overlap").score, 1 / 3);
  assert.equal(scoreTaste(left, left, "weighted").score, 1);
});

test("a synthetic ranking case distinguishes the weighted method from the baseline", () => {
  assert.equal(scoreTaste(maya, jordan, "overlap").score, scoreTaste(maya, lee, "overlap").score);
  assert.ok(scoreTaste(maya, jordan, "weighted").score > scoreTaste(maya, lee, "weighted").score);
  assert.ok(scoreTaste(maya, lee, "weighted").score > scoreTaste(maya, sam, "weighted").score);
});
