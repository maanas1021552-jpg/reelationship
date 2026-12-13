import assert from "node:assert/strict";
import test from "node:test";
import { parseDraft, readDraftText, saveDraft } from "../src/lib/profile-draft.ts";

const movies = [1, 2, 3, 4].map((id) => ({ id, title: `Film ${id}`, year: "2000", poster: null }));
const empty = { movies: [], genres: [], characters: [], directors: [], hotTake: "", movieNight: "" };

test("browser drafts accept an unfinished list and reject duplicate or extra films", () => {
  assert.deepEqual(parseDraft(JSON.stringify(empty)), empty);
  const partial = { ...empty, movies: [movies[2], movies[0]], step: 0 };
  assert.deepEqual(parseDraft(JSON.stringify(partial)), partial);
  assert.equal(parseDraft(JSON.stringify({ ...empty, movies: [movies[0], movies[0]] })), null);
  assert.equal(parseDraft(JSON.stringify({ ...empty, movies: [...movies, { ...movies[0], id: 5 }] })), null);
});

test("drafts retain movie order and progress while older drafts still load", (t) => {
  const stored = new Map();
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => stored.get(key) ?? null,
      setItem: (key, value) => stored.set(key, value),
    },
  });
  t.after(() => {
    if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
    else delete globalThis.localStorage;
  });
  const legacy = { ...empty, movies, hotTake: "An older draft" };
  assert.deepEqual(parseDraft(JSON.stringify(legacy)), legacy);
  const reordered = { ...legacy, movies: [movies[2], movies[0], movies[1], movies[3]] };
  saveDraft(reordered, 3);
  assert.deepEqual(parseDraft(readDraftText()), { ...reordered, step: 3 });
  saveDraft(empty, 0);
  assert.deepEqual(parseDraft(readDraftText()), { ...empty, step: 0 });
});
