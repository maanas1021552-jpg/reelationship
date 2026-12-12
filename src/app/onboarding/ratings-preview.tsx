"use client";

import { useEffect, useRef, useState } from "react";
import { inferTaste, sampleRatings, type FilmFeatures, type RatedFilm } from "@/lib/ratings-taste";
import type { Choice } from "./types";

type Sample = { films: (RatedFilm & FilmFeatures)[]; sampled: number; unavailable: number };

export function RatingsPreview({ ratings, genres, updateGenres }: {
  ratings: RatedFilm[];
  genres: Choice[];
  updateGenres: (genres: Choice[]) => void;
}) {
  const [sampleResult, setSampleResult] = useState<Sample>();
  const [minimum, setMinimum] = useState(4);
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
      if (!controller.signal.aborted) setSampleResult({ films: matched, sampled: sample.length, unavailable });
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Could not analyze ratings. Try again.");
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  const taste = sampleResult && inferTaste(sampleResult.films, minimum);

  return (
    <section className="ratings-preview" aria-labelledby="ratings-preview-heading">
      <h3 id="ratings-preview-heading">Taste preview</h3>
      <p className="muted">Compare films you rated 4 stars or higher with some you rated lower. Your ratings stay in this browser.</p>
      {ratings.some(({ rating }) => rating >= 4) ? (
        <button className="button button-outline" type="button" disabled={pending} onClick={() => void analyze()}>
          {pending ? "Analyzing ratings…" : sampleResult ? "Analyze again" : "Analyze my ratings"}
        </button>
      ) : <p className="muted">Add a rating of at least four stars on Letterboxd to try this.</p>}
      {error && <p role="alert">{error}</p>}
      {sampleResult && taste && <>
        <fieldset className="ratings-cutoff">
          <legend>Minimum rating for favorites</legend>
          <div className="ratings-cutoff-options">
            {[4, 4.5, 5].map((rating) => (
              <label key={rating}>
                <input type="radio" name="ratings-cutoff" checked={minimum === rating} onChange={() => setMinimum(rating)} />
                {rating}{rating < 5 ? "+" : ""} stars
              </label>
            ))}
          </div>
        </fieldset>
        <p role="status">Matched {taste.matched} of {sampleResult.sampled} sampled films. {taste.favorites} at this cutoff.</p>
        {sampleResult.unavailable > 0 && <p className="muted">Some catalog requests failed. You can retry the analysis.</p>}
        {taste.favorites === 0 ? <p className="muted">No matched films meet this cutoff. Try a lower rating.</p> :
          <div className="ratings-preview-results">
            <fieldset>
              <legend>Genres to add to your profile</legend>
              {taste.genres.length ? <ul className="ratings-genre-options">
                {taste.genres.map(({ id, name, examples }) => {
                  const selected = genres.some((genre) => genre.id === id);
                  return <li key={id}><label>
                    <input type="checkbox" checked={selected} onChange={() => updateGenres(selected
                      ? genres.filter((genre) => genre.id !== id)
                      : [...genres, { id, name }])} />
                    <span><strong>{name}</strong><small className="muted">{examples.join(" · ")}</small></span>
                  </label></li>;
                })}
              </ul> : <p className="muted">Too little genre evidence in this sample.</p>}
            </fieldset>
            <div>
              <h4>Actors</h4>
              {taste.actors.length ? <ol>
                {taste.actors.map(({ id, name, examples }) => (
                  <li key={id}><strong>{name}</strong><small className="muted">{examples.join(" · ")}</small></li>
                ))}
              </ol> : <p className="muted">Too little cast evidence in this sample.</p>}
            </div>
          </div>}
      </>}
    </section>
  );
}
