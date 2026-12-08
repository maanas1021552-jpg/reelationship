import { GenreReel } from "./genre-reel";
import { alignmentLevel, type Alignment } from "../../lib/compatibility/alignment-level";

export function AlignmentSummary({ alignment, pair }: { alignment: Alignment; pair: string }) {
  const level = alignmentLevel(alignment.score);
  const genres = alignment.breakdown.find(({ signal }) => signal === "genres")?.shared ?? [];

  return (
    <div className="alignment-summary">
      <p aria-live="polite">{level?.label ?? "Not enough preferences to compare"}</p>
      {level && alignment.coverage < 1 && <p className="muted">Based on the preferences available from both profiles.</p>}
      {genres.length > 0 && <GenreReel key={JSON.stringify([pair, genres])} genres={genres} />}
    </div>
  );
}
