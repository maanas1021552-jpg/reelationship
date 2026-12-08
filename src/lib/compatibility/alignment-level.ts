import type { scoreTaste } from "./score";

export type Alignment = ReturnType<typeof scoreTaste>;

const levels = ["No overlap", "Little overlap", "Some overlap", "Strong overlap", "Very strong overlap"] as const;

export function alignmentLevel(score: number | null) {
  if (score === null) return null;
  const value = score <= 0 ? 0 : score < 0.15 ? 1 : score < 0.4 ? 2 : score < 0.7 ? 3 : 4;
  return { value, label: levels[value] };
}
