import { samples } from "./samples.ts";
import { scoreTaste } from "./score.ts";

export type Decision = "like" | "pass";
export type Decisions = Readonly<Partial<Record<string, Decision>>>;

function pair(from: string, to: string) {
  return JSON.stringify([from, to]);
}

export function decide(decisions: Decisions, from: string, to: string, decision: Decision): Decisions {
  const key = pair(from, to);
  if (from === to || decisions[key] || !samples.some(({ id }) => id === from) || !samples.some(({ id }) => id === to)) {
    return decisions;
  }
  return { ...decisions, [key]: decision };
}

export function getMatches(viewer: string, decisions: Decisions) {
  return samples.filter(({ id }) =>
    id !== viewer && decisions[pair(viewer, id)] === "like" && decisions[pair(id, viewer)] === "like",
  );
}

export function getCandidates(viewer: string, decisions: Decisions) {
  const profile = samples.find(({ id }) => id === viewer);
  if (!profile) return [];

  return samples.filter(({ id }) => id !== viewer && !decisions[pair(viewer, id)])
    .map((candidate) => ({
      ...candidate,
      alignment: scoreTaste(profile.taste, candidate.taste, "weighted"),
    }))
    .sort((a, b) => (b.alignment.score ?? -1) - (a.alignment.score ?? -1) || a.name.localeCompare(b.name));
}
