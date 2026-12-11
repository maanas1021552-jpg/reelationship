"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AlignmentSummary } from "../compatibility/alignment-summary";
import { decide, draftViewer, getCandidates, getMatches, type Decision, type Decisions } from "../../lib/compatibility/discovery";
import { samples } from "../../lib/compatibility/samples";
import { parseDraft, readDraftText, subscribeToDraft } from "../../lib/profile-draft";

const readServerDraft = () => null;

export function DiscoveryDemo() {
  const rawDraft = useSyncExternalStore(subscribeToDraft, readDraftText, readServerDraft);
  const draft = useMemo(() => parseDraft(rawDraft) ?? undefined, [rawDraft]);
  const [chosenViewer, setViewer] = useState<string>();
  const viewer = chosenViewer && (chosenViewer !== draftViewer || draft)
    ? chosenViewer : draft ? draftViewer : samples[0].id;
  const browsingAsDraft = viewer === draftViewer;
  const [decisions, setDecisions] = useState<Decisions>({});
  const [notice, setNotice] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const currentViewer = samples.find(({ id }) => id === viewer);
  const candidates = getCandidates(viewer, decisions, draft);
  const candidate = candidates[0];
  const matches = getMatches(viewer, decisions);
  const shared = new Map(candidate?.alignment.breakdown.map(({ signal, shared }) => [signal, shared]));
  const films = shared.get("movies") ?? [];
  const genres = shared.get("genres") ?? [];
  const directors = shared.get("directors") ?? [];

  function respond(choice: Decision) {
    if (!candidate) return;
    const next = decide(decisions, viewer, candidate.id, choice, draft);
    if (next === decisions) return;
    const matched = getMatches(viewer, next).some(({ id }) => id === candidate.id);
    setDecisions(next);
    setNotice(matched ? `You and ${candidate.name} matched.` :
      choice === "like" ? `You liked ${candidate.name}.` : `You passed on ${candidate.name}.`);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }

  return (
    <div className="onboarding-panel discovery-demo">
      <div className="discovery-controls movie-search">
        <div>
          <label htmlFor="discovery-viewer">Browse as</label>
          <select id="discovery-viewer" value={viewer} onChange={(event) => {
            setViewer(event.target.value);
            setNotice("");
          }}>
            {draft && <option value={draftViewer}>Your draft</option>}
            {samples.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </div>
        <button className="button button-outline" type="button" disabled={!Object.keys(decisions).length} onClick={() => {
          setDecisions({});
          setNotice("Demo reset.");
        }}>Reset demo</button>
      </div>

      <section className="discovery-card" aria-labelledby="discovery-profile">
        {candidate ? (
          <>
            <AlignmentSummary alignment={candidate.alignment} pair={`${viewer}:${candidate.id}`}>
              <h2 id="discovery-profile" ref={heading} tabIndex={-1}>{candidate.name}</h2>
            </AlignmentSummary>
            <div className="discovery-taste">
              <div>
                <h3>Top four films</h3>
                <ol>
                  {candidate.taste.movies.map(({ id, title }) => <li key={id}>{title}</li>)}
                </ol>
              </div>
              <div>
                <h3>Shared favorites</h3>
                <p className="muted">{films.length ? films.join(", ") : "No shared favorites"}</p>
                {genres.length > 0 && <p className="muted">Shared genres · {genres.join(", ")}</p>}
                {directors.length > 0 && <p className="muted">Shared directors · {directors.join(", ")}</p>}
                <p className="muted">{candidates.length} {candidates.length === 1 ? "profile" : "profiles"} left</p>
              </div>
            </div>
            <div className="onboarding-actions">
              <button className="button button-outline" type="button" onClick={() => respond("pass")}>Pass</button>
              <button className="button button-primary" type="button" onClick={() => respond("like")}>Like</button>
            </div>
          </>
        ) : <>
          <h2 id="discovery-profile" ref={heading} tabIndex={-1}>You’re all caught up</h2>
          <p className="muted">{browsingAsDraft ? "Reset to see the sample profiles again." : "Switch profiles to try the other side, or reset to start again."}</p>
        </>}
      </section>

      <p role="status" className="discovery-notice">{notice}</p>
      {!browsingAsDraft && <section className="discovery-matches" aria-labelledby="discovery-matches">
        <h2 id="discovery-matches">{currentViewer?.name}’s matches</h2>
        {matches.length ? <ul>{matches.map(({ id, name }) => <li key={id}>{name}</li>)}</ul> :
          <p className="muted">A match appears here after both profiles like each other.</p>}
      </section>}
    </div>
  );
}
