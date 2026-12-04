type ID = number | string;

type Preference = { id: ID; name: string };

export type Taste = {
  movies: readonly { id: ID; title: string }[];
  genres: readonly Preference[];
  directors: readonly Preference[];
  characters: readonly Preference[];
};

export type Model = "overlap" | "weighted";

const weights = {
  overlap: { movies: 1, genres: 1, directors: 0, characters: 0 },
  weighted: { movies: 55, genres: 25, directors: 12, characters: 8 },
} as const;

const signals = ["movies", "genres", "directors", "characters"] as const;
type Signal = (typeof signals)[number];

function index(taste: Taste, signal: Signal, ranked: boolean) {
  const items = signal === "movies"
    ? taste.movies.map(({ id, title }) => ({ id, name: title }))
    : taste[signal];
  const unique = new Map<ID, { name: string; weight: number }>();
  for (const { id, name } of items) {
    if (!unique.has(id)) {
      unique.set(id, { name, weight: ranked ? Math.max(1, 4 - unique.size) : 1 });
    }
  }
  return unique;
}

export function scoreTaste(left: Taste, right: Taste, model: Model) {
  let totalWeight = 0;
  let weightedScore = 0;
  const breakdown: { signal: Signal; similarity: number | null; shared: string[] }[] = [];

  for (const signal of signals) {
    const weight = weights[model][signal];
    if (!weight) continue;
    const ranked = model === "weighted" && signal === "movies";
    const a = index(left, signal, ranked);
    const b = index(right, signal, ranked);
    if (!a.size || !b.size) {
      breakdown.push({ signal, similarity: null, shared: [] });
      continue;
    }

    let intersection = 0;
    let union = 0;
    const shared: string[] = [];
    for (const id of new Set([...a.keys(), ...b.keys()])) {
      const first = a.get(id);
      const second = b.get(id);
      const x = first?.weight ?? 0;
      const y = second?.weight ?? 0;
      intersection += Math.min(x, y);
      union += Math.max(x, y);
      if (first && second) shared.push(first.name);
    }

    const similarity = intersection / union;
    totalWeight += weight;
    weightedScore += similarity * weight;
    breakdown.push({ signal, similarity, shared });
  }

  return {
    score: totalWeight ? weightedScore / totalWeight : null,
    coverage: totalWeight / Object.values(weights[model]).reduce<number>((sum, weight) => sum + weight, 0),
    breakdown,
  };
}
