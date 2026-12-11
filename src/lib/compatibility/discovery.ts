import { samples } from "./samples.ts";
import { scoreTaste, type Taste } from "./score.ts";

export type Decision = "like" | "pass";
export type Decisions = Readonly<Partial<Record<string, Decision>>>;
export const draftViewer = "draft";

function pair(from: string, to: string) {
  return JSON.stringify([from, to]);
}

export function decide(decisions: Decisions, from: string, to: string, decision: Decision, draft?: Taste): Decisions {
  const key = pair(from, to);
  const validViewer = from === draftViewer ? Boolean(draft) : samples.some(({ id }) => id === from);
  if (from === to || decisions[key] || !validViewer || !samples.some(({ id }) => id === to)) {
    return decisions;
  }
  return { ...decisions, [key]: decision };
}

export function getMatches(viewer: string, decisions: Decisions) {
  return samples.filter(({ id }) =>
    id !== viewer && decisions[pair(viewer, id)] === "like" && decisions[pair(id, viewer)] === "like",
  );
}

export function getCandidates(viewer: string, decisions: Decisions, draft?: Taste) {
  const taste = viewer === draftViewer
    ? draft && { ...draft, characters: [] } // The samples use fictional character IDs.
    : samples.find(({ id }) => id === viewer)?.taste;
  if (!taste) return [];

  return samples.filter(({ id }) => id !== viewer && !decisions[pair(viewer, id)])
    .map((candidate) => ({
      ...candidate,
      alignment: scoreTaste(taste, candidate.taste, "weighted"),
    }))
    .sort((a, b) => (b.alignment.score ?? -1) - (a.alignment.score ?? -1) || a.name.localeCompare(b.name));
}
