import assert from "node:assert/strict";
import test from "node:test";
import { decide, draftViewer, getCandidates, getMatches } from "../src/lib/compatibility/discovery.ts";
import { parseDraft } from "../src/lib/profile-draft.ts";

const ids = (profiles) => profiles.map(({ id }) => id);

test("a saved draft ranks fictional profiles using catalog IDs and stays outside the candidate pool", () => {
  const draft = parseDraft(JSON.stringify({
    movies: [
      { id: 348, title: "Alien" }, { id: 10331, title: "Night of the Living Dead" },
      { id: 603, title: "The Matrix" }, { id: 438631, title: "Dune" },
    ],
    genres: [{ id: 878, name: "Science Fiction" }],
    directors: [{ id: 14999, name: "George A. Romero" }],
    characters: [], hotTake: "", movieNight: "",
  }));
  assert.ok(draft);
  const candidates = getCandidates(draftViewer, {}, draft);
  assert.equal(candidates.length, 4);
  assert.equal(candidates[0].id, "sam");
  assert.deepEqual(candidates[0].alignment.breakdown.find(({ signal }) => signal === "movies").shared,
    ["Alien", "Night of the Living Dead"]);
  const decisions = decide({}, draftViewer, "sam", "like", draft);
  assert.ok(!ids(getCandidates(draftViewer, decisions, draft)).includes("sam"));
  assert.ok(!ids(getCandidates("sam", decisions, draft)).includes(draftViewer));
  assert.equal(decide(decisions, "sam", draftViewer, "like", draft), decisions);
  assert.deepEqual(getMatches(draftViewer, decisions), []);
});

test("discovery ranks fictional candidates and hides the viewer and resolved choices", () => {
  assert.deepEqual(ids(getCandidates("maya", {})), ["jordan", "lee", "sam"]);
  const decisions = decide({}, "maya", "jordan", "pass");
  assert.deepEqual(ids(getCandidates("maya", decisions)), ["lee", "sam"]);
  assert.ok(ids(getCandidates("jordan", decisions)).includes("maya"));
  assert.deepEqual(getCandidates("unknown", decisions), []);
});

test("mutual likes create exactly one match for each profile", () => {
  const oneWay = decide({}, "maya", "jordan", "like");
  assert.deepEqual(getMatches("maya", oneWay), []);
  const mutual = decide(oneWay, "jordan", "maya", "like");
  assert.deepEqual(ids(getMatches("maya", mutual)), ["jordan"]);
  assert.deepEqual(ids(getMatches("jordan", mutual)), ["maya"]);
  assert.equal(decide(mutual, "jordan", "maya", "like"), mutual);
});

test("passes, self-actions, and unknown profiles do not create matches", () => {
  const decisions = decide(decide({}, "maya", "jordan", "like"), "jordan", "maya", "pass");
  assert.deepEqual(getMatches("maya", decisions), []);
  assert.equal(decide(decisions, "jordan", "maya", "like"), decisions);
  assert.equal(decide(decisions, "maya", "maya", "like"), decisions);
  assert.equal(decide(decisions, "maya", "unknown", "like"), decisions);
});
