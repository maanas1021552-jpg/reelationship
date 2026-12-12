"use client";

import { useEffect, useRef, useState } from "react";
import { inferTaste, sampleRatings, type FilmFeatures, type RatedFilm } from "@/lib/ratings-taste";

type Taste = ReturnType<typeof inferTaste> & { sampled: number; unavailable: number };

export function RatingsPreview({ ratings }: { ratings: RatedFilm[] }) {
  const [taste, setTaste] = useState<Taste>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function analyze() {
    if (request.current) return;
    const sample = sampleRatings(ratings);
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError("");
    try {
      const matched: (RatedFilm & FilmFeatures)[] = [];
      let unavailable = 0;
      for (let start = 0; start < sample.length; start += 6) {
        const batch = sample.slice(start, start + 6);
        const films = batch.map(({ title, year }) => ({ title, year }));
        const query = new URLSearchParams({ mode: "taste-metadata", films: JSON.stringify(films) });
        const response = await fetch(`/api/movies?${query}`, { signal: controller.signal });
        const data: { films?: (FilmFeatures | null)[]; unavailable?: number; error?: string } = await response.json();
        if (!response.ok || !data.films) {
          if (!matched.length) throw new Error(data.error ?? "Could not load film credits. Try again.");
          unavailable += sample.length - start;
          break;
        }
        unavailable += data.unavailable ?? 0;
        data.films.forEach((features, index) => {
          if (features && batch[index]) matched.push({ ...batch[index], ...features });
        });
      }
      if (!controller.signal.aborted) setTaste({ ...inferTaste(matched), sampled: sample.length, unavailable });
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Could not analyze ratings. Try again.");
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  const groups = taste && [
    { label: "Genres", entries: taste.genres },
    { label: "Actors", entries: taste.actors },
  ];

  return (
    <section className="ratings-preview" aria-labelledby="ratings-preview-heading">
      <h3 id="ratings-preview-heading">Taste preview</h3>
      <p className="muted">Compare films you rated 4 stars or higher with some you rated lower. Your ratings stay in this browser.</p>
      {ratings.some(({ rating }) => rating >= 4) ? (
        <button className="button button-outline" type="button" disabled={pending} onClick={() => void analyze()}>
          {pending ? "Analyzing ratings…" : taste ? "Analyze again" : "Analyze my ratings"}
        </button>
      ) : <p className="muted">Add a rating of at least four stars on Letterboxd to try this.</p>}
      {error && <p role="alert">{error}</p>}
      {taste && groups && <>
        <p role="status">Matched {taste.matched} of {taste.sampled} sampled films, including {taste.favorites} rated 4 stars or higher.</p>
        {taste.unavailable > 0 && <p className="muted">Some catalog requests failed. You can retry the analysis.</p>}
        {taste.favorites === 0 ? <p className="muted">No highly rated films matched the catalog.</p> :
          <div className="ratings-preview-results">
            {groups.map(({ label, entries }) => (
              <div key={label}>
                <h4>{label}</h4>
                {entries.length ? <ol>
                  {entries.map(({ id, name, examples }) => (
                    <li key={id}><strong>{name}</strong><span className="muted">{examples.join(" · ")}</span></li>
                  ))}
                </ol> : <p className="muted">Too little evidence in this sample.</p>}
              </div>
            ))}
          </div>}
      </>}
    </section>
  );
}
