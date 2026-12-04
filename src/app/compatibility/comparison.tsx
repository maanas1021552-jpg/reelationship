"use client";

import { useState } from "react";
import { samples } from "../../lib/compatibility/samples";
import { scoreTaste, type Model } from "../../lib/compatibility/score";

const labels = { movies: "Favorite films", genres: "Genres", directors: "Directors", characters: "Characters" };
const index = (value: number) => Math.round(value * 100);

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
        <h2 id="taste-result">Cinematic alignment</h2>
        <p className="taste-index" aria-live="polite">
          {result.score === null ? "Insufficient shared preference data" : <>{index(result.score)} <span>/ 100</span></>}
        </p>
        <p className="muted">Comparable signals cover {index(result.coverage)}% of this method’s configured weight.</p>
        <dl className="review-details">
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
