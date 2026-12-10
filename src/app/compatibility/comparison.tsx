"use client";

import { useState } from "react";
import { AlignmentSummary } from "./alignment-summary";
import { samples as demoProfiles } from "../../lib/compatibility/samples";
import { scoreTaste, type Model } from "../../lib/compatibility/score";

const samples = [...demoProfiles, {
  id: "casey",
  name: "Casey",
  taste: {
    ...demoProfiles[0].taste,
    genres: [...demoProfiles[0].taste.genres, { id: "action", name: "Action" }],
    movies: [...demoProfiles[0].taste.movies.slice(0, 3), { id: "bttf", title: "Back to the Future" }],
  },
}, {
  id: "avery",
  name: "Avery",
  taste: {
    ...demoProfiles[2].taste,
    genres: [...demoProfiles[2].taste.genres, { id: "action", name: "Action" }],
  },
}];

const labels = { movies: "Favorite films", genres: "Genres", directors: "Directors", characters: "Characters" };

export function Comparison() {
  const [left, setLeft] = useState(0);
  const [right, setRight] = useState(1);
  const [model, setModel] = useState<Model>("weighted");
  const result = scoreTaste(samples[left].taste, samples[right].taste, model);

  return (
    <div className="onboarding-panel">
      <div className="taste-controls movie-search">
        <label>First profile
          <select value={left} onChange={(event) => {
            const selected = Number(event.target.value);
            setLeft(selected);
            if (selected === right) setRight(left);
          }}>
            {samples.map(({ id, name }, i) => <option key={id} value={i}>{name}</option>)}
          </select>
        </label>
        <label>Second profile
          <select value={right} onChange={(event) => setRight(Number(event.target.value))}>
            {samples.map(({ id, name }, i) => <option key={id} value={i} disabled={i === left}>{name}</option>)}
          </select>
        </label>
        <label>Scoring method
          <select value={model} onChange={(event) => setModel(event.target.value === "overlap" ? "overlap" : "weighted")}>
            <option value="weighted">Weighted preferences</option>
            <option value="overlap">Shared film and genre overlap</option>
          </select>
        </label>
      </div>
      <section className="profile-card" aria-labelledby="taste-result">
        <AlignmentSummary alignment={result} pair={`${samples[left].id}:${samples[right].id}`}>
          <h2 id="taste-result">{samples[left].name} &amp; {samples[right].name}</h2>
        </AlignmentSummary>
        <dl className="review-details comparison-details">
          {result.breakdown.map(({ signal, similarity, shared }) => (
            <div key={signal}>
              <dt>{labels[signal]}</dt>
              <dd>{similarity === null ? "Missing on at least one profile" : shared.length ? shared.join(", ") : "No overlap"}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
