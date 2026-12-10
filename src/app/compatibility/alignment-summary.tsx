import type { ReactNode } from "react";
import { GenreReel } from "./genre-reel";
import { alignmentLevel, type Alignment } from "../../lib/compatibility/alignment-level";

export function AlignmentSummary({ alignment, pair, children }: { alignment: Alignment; pair: string; children: ReactNode }) {
  const level = alignmentLevel(alignment.score);
  const genres = alignment.breakdown.find(({ signal }) => signal === "genres")?.shared ?? [];

  return (
    <GenreReel key={JSON.stringify([pair, genres])} genres={genres}>
      {children}
      <div className="alignment-summary">
        <p aria-live="polite">{level?.label ?? "Not enough preferences to compare"}</p>
        {level && alignment.coverage < 1 && <p className="muted">Based on the preferences available from both profiles.</p>}
      </div>
    </GenreReel>
  );
}
