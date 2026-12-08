import { alignmentLevel } from "../../lib/compatibility/alignment-level";

export function AlignmentMeter({ score, coverage }: { score: number | null; coverage: number }) {
  const level = alignmentLevel(score);

  return (
    <div className="alignment-meter">
      {level && (
        <div className="alignment-meter-track" role="meter" aria-label="Movie taste overlap"
          aria-valuemin={0} aria-valuemax={4} aria-valuenow={level.value} aria-valuetext={level.label}>
          {[1, 2, 3, 4].map((segment) => (
            <span key={segment} aria-hidden="true" data-filled={segment <= level.value} />
          ))}
        </div>
      )}
      <p aria-live="polite">{level?.label ?? "Not enough preferences to compare"}</p>
      {level && coverage < 1 && <p className="muted">Based on the preferences available from both profiles.</p>}
    </div>
  );
}
