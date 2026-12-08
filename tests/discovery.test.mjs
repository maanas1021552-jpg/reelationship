import assert from "node:assert/strict";
import test from "node:test";
import { decide, getCandidates, getMatches } from "../src/lib/compatibility/discovery.ts";

const ids = (profiles) => profiles.map(({ id }) => id);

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
