"use client";

import Image from "next/image";
import Link from "next/link";
import { letterboxdUsername } from "@/lib/letterboxd-import";
import { Reveal } from "../scroll-motion";
import { useRef, useState, useSyncExternalStore, useTransition, type FormEvent, type ReactNode } from "react";
import { loadProfile, saveProfile } from "./profile-actions";
import type { Character, Choice, Credits, Movie, Profile } from "./types";

const storageKey = "reelationship:cinematic-draft:v1";
const steps = ["Top four films", "Favorite genres", "Characters and directors", "Movie prompts", "Review"];
const emptyProfile: Profile = { movies: [], genres: [], characters: [], directors: [], hotTake: "", movieNight: "" };

function readDraft(): Profile {
  try {
    const draft = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (
      Array.isArray(draft?.movies) && draft.movies.length === 4 &&
      draft.movies.every((movie: Movie | null) => movie && Number.isSafeInteger(movie.id) && typeof movie.title === "string") &&
      new Set(draft.movies.map((movie: Movie) => movie.id)).size === 4 &&
      Array.isArray(draft.genres) && Array.isArray(draft.characters) && Array.isArray(draft.directors) &&
      typeof draft.hotTake === "string" && typeof draft.movieNight === "string"
    ) return draft;
  } catch {
    // Storage can be disabled or contain an unreadable draft.
  }
  return emptyProfile;
}

function useMovieData<T>(endpoint = "/api/movies") {
  const [data, setData] = useState<T>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [retryAt, setRetryAt] = useState(0);

  async function load(params: Record<string, string>) {
    if (Date.now() < retryAt) {
      setError("Too many requests. Wait a moment and try again.");
      return;
    }
    setData(undefined);
    setError("");
    setPending(true);
    try {
      const response = await fetch(`${endpoint}?${new URLSearchParams(params)}`);
      const payload = await response.json();
      if (response.status === 429) {
        const retry = response.headers.get("Retry-After") ?? "30";
        const delay = /^\d+$/.test(retry) ? Date.now() + Number(retry) * 1000 : Date.parse(retry);
        setRetryAt(Number.isFinite(delay) ? delay : Date.now() + 30_000);
      }
      if (!response.ok) throw new Error(payload.error ?? "Movie data is unavailable.");
      setData(payload);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Movie data is unavailable.");
    } finally {
      setPending(false);
    }
  }

  return { data, load, pending, error };
}

function Poster({ movie }: { movie: Movie }) {
  return (
    <div className="onboarding-poster">
      {movie.poster && /^\/[\w-]+\.(jpe?g|png|webp)$/i.test(movie.poster) && (
        <Image
          src={`https://image.tmdb.org/t/p/w342${movie.poster}`}
          width={342}
          height={513}
          alt=""
          unoptimized
        />
      )}
    </div>
  );
}

function MovieTitle({ movie }: { movie: Movie }) {
  return <span>{movie.title} <span className="muted">({movie.year || "year unavailable"})</span></span>;
}

function LetterboxdImporter({ hasMovies, enabled, update }: { hasMovies: boolean; enabled: boolean; update: (movies: Movie[]) => void }) {
  const [profile, setProfile] = useState("");
  const [titles, setTitles] = useState("");
  const [notice, setNotice] = useState("");
  const username = letterboxdUsername(profile);
  const lookup = useMovieData<{ selections: { title: string; year: string; movie: Movie | null }[] }>(enabled ? "/api/letterboxd" : "/api/movies");
  const selections = lookup.data?.selections ?? [];
  const movies = [...new Map(selections.flatMap(({ movie }) => movie ? [[movie.id, movie] as const] : [])).values()];

  return (
    <details className="letterboxd-import">
      <summary>Import from Letterboxd</summary>
      <form className="movie-search" onSubmit={(event) => {
        event.preventDefault();
        setNotice("");
        if (lookup.pending) return;
        if (enabled && username) void lookup.load({ profile: username });
        if (!enabled && titles.trim()) void lookup.load({ mode: "favorites", titles });
      }}>
        <label htmlFor="letterboxd-profile">Public profile URL or username{!enabled && " (optional)"}</label>
        <div className="onboarding-actions">
          <input id="letterboxd-profile" type="search" value={profile} maxLength={200} required={enabled} onChange={(event) => setProfile(event.target.value)} />
          {enabled ? (
            <button className="button button-outline" disabled={lookup.pending || !username}>Find favorites</button>
          ) : username && (
            <a className="button button-outline" href={`https://letterboxd.com/${username}/`} target="_blank" rel="noreferrer">Open profile</a>
          )}
        </div>
        {!enabled && (
          <>
            <label htmlFor="letterboxd-titles">Paste the favorite films in order</label>
            <textarea id="letterboxd-titles" value={titles} rows={4} maxLength={450} required
              placeholder={"Dune (2021)\nInterstellar (2014)"} onChange={(event) => setTitles(event.target.value)} />
            <p className="muted">One film per line, written as Title (Year).</p>
            <div><button className="button button-outline" disabled={lookup.pending}>Find films</button></div>
          </>
        )}
      </form>
      {lookup.pending && <p role="status">Finding favorite films…</p>}
      {lookup.error && <p role="alert">{lookup.error}</p>}
      {selections.length > 0 && !notice && (
        <div className="letterboxd-preview">
          <ol>
            {selections.map(({ title, year, movie }, index) => (
              <li key={index}>{title}{year && ` (${year})`}{!movie && " · Search for this film manually"}</li>
            ))}
          </ol>
          {movies.length > 0 && <button className="button button-primary" type="button" onClick={() => {
            update(movies);
            setNotice(`Added ${movies.length} ${movies.length === 1 ? "film" : "films"} in the original order.`);
          }}>{hasMovies ? "Replace my selected films" : "Use these films"}</button>}
        </div>
      )}
      {notice && <p role="status">{notice}</p>}
    </details>
  );
}

function MoviePicker({ movies, update, letterboxdEnabled }: { movies: Movie[]; update: (movies: Movie[]) => void; letterboxdEnabled: boolean }) {
  const [query, setQuery] = useState("");
  const search = useMovieData<{ movies: Movie[] }>();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim() && !search.pending) void search.load({ q: query.trim() });
  }

  return (
    <>
      <p aria-live="polite">{movies.length} of 4 films selected</p>
      {movies.length > 0 && <ol className="movie-options">
        {movies.map((movie) => (
          <li key={movie.id}>
            <Poster movie={movie} />
            <MovieTitle movie={movie} />
            <button type="button" className="button button-outline" onClick={() => update(movies.filter(({ id }) => id !== movie.id))} aria-label={`Remove ${movie.title}`}>Remove</button>
          </li>
        ))}
      </ol>}
      <LetterboxdImporter hasMovies={movies.length > 0} enabled={letterboxdEnabled} update={update} />
      <form className="movie-search" onSubmit={submit}>
        <label htmlFor="movie-title">Movie title</label>
        <div className="onboarding-actions">
          <input id="movie-title" type="search" value={query} maxLength={100} required onChange={(event) => setQuery(event.target.value)} />
          <button className="button button-outline" disabled={search.pending}>Search</button>
        </div>
      </form>
      {search.pending && <p role="status">Searching movies…</p>}
      {search.error && <p role="alert">{search.error}</p>}
      {search.data && search.data.movies.length === 0 && <p role="status">No films found. Try a different title.</p>}
      {search.data && (
        <ul className="movie-options" aria-label="Search results">
          {search.data.movies.map((movie) => {
            const selected = movies.some(({ id }) => id === movie.id);
            return (
              <li key={movie.id}>
                <Poster movie={movie} />
                <MovieTitle movie={movie} />
                <button type="button" className="button button-outline" disabled={selected || movies.length >= 4} onClick={() => update([...movies, movie])} aria-label={selected ? undefined : `Add ${movie.title} ${movie.year}`}>
                  {selected ? "Selected" : "Add"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function Choices<T extends Choice | Character>({ label, options, selected, update }: {
  label: string; options: T[]; selected: T[]; update: (items: T[]) => void;
}) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <ul className="choice-list">
        {options.map((option) => {
          const checked = selected.some(({ id }) => id === option.id);
          return (
            <li key={option.id}>
              <label>
                <input type="checkbox" checked={checked} onChange={() => update(checked ? selected.filter(({ id }) => id !== option.id) : [...selected, option])} />
                {option.name}
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

function GenrePicker({ selected, update }: { selected: Choice[]; update: (genres: Choice[]) => void }) {
  const genres = useMovieData<{ genres: Choice[] }>();
  return (
    <>
      {!genres.data && <button className="button button-outline" disabled={genres.pending} onClick={() => void genres.load({ mode: "genres" })}>Load genres</button>}
      {genres.pending && <p role="status">Loading genres…</p>}
      {genres.error && <p role="alert">{genres.error}</p>}
      {genres.data && <Choices label="Movie genres" options={genres.data.genres} selected={selected} update={update} />}
    </>
  );
}

function CreditPicker({ profile, update }: { profile: Profile; update: (patch: Partial<Profile>) => void }) {
  const credits = useMovieData<Credits>();
  const [movieId, setMovieId] = useState(String(profile.movies[0].id));
  return (
    <>
      <form className="movie-search" onSubmit={(event) => {
        event.preventDefault();
        if (!credits.pending) void credits.load({ mode: "credits", id: movieId });
      }}>
        <label htmlFor="credit-movie">Choose a film from your top four</label>
        <div className="onboarding-actions">
          <select id="credit-movie" value={movieId} disabled={credits.pending} onChange={(event) => setMovieId(event.target.value)}>
            {profile.movies.map(({ id, title, year }) => <option key={id} value={id}>{title} {year && `(${year})`}</option>)}
          </select>
          <button className="button button-outline" disabled={credits.pending}>Load credits</button>
        </div>
      </form>
      {credits.pending && <p role="status">Loading credits…</p>}
      {credits.error && <p role="alert">{credits.error}</p>}
      {credits.data && (
        <>
          {credits.data.characters.length > 0 && <Choices label="Characters" options={credits.data.characters} selected={profile.characters} update={(characters) => update({ characters })} />}
          {credits.data.directors.length > 0 && <Choices label="Directors" options={credits.data.directors} selected={profile.directors} update={(directors) => update({ directors })} />}
          {!credits.data.characters.length && !credits.data.directors.length && <p role="status">No credits found for this film.</p>}
        </>
      )}
      <Choices label="Your selected characters" options={profile.characters} selected={profile.characters} update={(characters) => update({ characters })} />
      <Choices label="Your selected directors" options={profile.directors} selected={profile.directors} update={(directors) => update({ directors })} />
    </>
  );
}

function Review({ profile }: { profile: Profile }) {
  const details = [
    ["Genres", profile.genres.map(({ name }) => name).join(", ")],
    ["Characters", profile.characters.map(({ name }) => name).join(", ")],
    ["Directors", profile.directors.map(({ name }) => name).join(", ")],
    ["My movie hot take", profile.hotTake.trim()],
    ["My ideal movie night", profile.movieNight.trim()],
  ].filter(([, value]) => value);

  return (
    <article className="profile-card" aria-label="Your cinematic profile preview">
      <Reveal as="h3">Your top four films</Reveal>
      <Reveal as="ol" className="poster-grid" stagger>
        {profile.movies.map((movie) => <li key={movie.id}><Poster movie={movie} /><p><MovieTitle movie={movie} /></p></li>)}
      </Reveal>
      {details.length > 0 && <dl className="review-details">{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
    </article>
  );
}

function ProfileWizard({ letterboxdEnabled }: { letterboxdEnabled: boolean }) {
  const [profile, setProfile] = useState(readDraft);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState("");
  const [accountRequired, setAccountRequired] = useState(false);
  const [pending, startTransition] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);

  function update(patch: Partial<Profile>) {
    setProfile((current) => ({ ...current, ...patch }));
    setStatus("");
  }

  function goTo(next: number) {
    setStep(next);
    setStatus("");
    requestAnimationFrame(() => heading.current?.focus());
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(profile));
      setStatus("Profile draft saved in this browser.");
    } catch {
      setStatus("This browser could not save your profile draft.");
    }
  }

  function syncProfile(operation: "load" | "save") {
    setStatus("");
    setAccountRequired(false);
    startTransition(async () => {
      try {
        const result = operation === "load" ? await loadProfile() : await saveProfile(profile);
        if (result.profile) {
          setProfile(result.profile);
          goTo(4);
        }
        setStatus(result.message);
        setAccountRequired(Boolean(result.accountRequired));
      } catch {
        setStatus("Could not reach your account. Please try again.");
      }
    });
  }

  const panels: ReactNode[] = [
    <MoviePicker key="movies" movies={profile.movies} letterboxdEnabled={letterboxdEnabled} update={(movies) => update({ movies })} />,
    <GenrePicker key="genres" selected={profile.genres} update={(genres) => update({ genres })} />,
    <CreditPicker key="credits" profile={profile} update={update} />,
    <div key="prompts" className="movie-search">
      <label htmlFor="hot-take">My movie hot take</label>
      <textarea id="hot-take" rows={3} maxLength={280} value={profile.hotTake} onChange={(event) => update({ hotTake: event.target.value })} />
      <label htmlFor="movie-night">My ideal movie night</label>
      <textarea id="movie-night" rows={3} maxLength={280} value={profile.movieNight} onChange={(event) => update({ movieNight: event.target.value })} />
    </div>,
    <Review key="review" profile={profile} />,
  ];

  return (
    <section aria-labelledby="onboarding-step" className="onboarding-panel">
      <h2 id="onboarding-step" ref={heading} tabIndex={-1}>{steps[step]}</h2>
      <p className="step-count">Step {step + 1} of {steps.length}</p>
      {step === 0 && <p className="muted">Pick four films in the order you want them to appear.</p>}
      {step === 0 && <div className="onboarding-actions">
        <button className="button button-outline" disabled={pending} onClick={() => syncProfile("load")}>Load saved profile</button>
      </div>}
      {step > 0 && step < 4 && <p className="muted">Optional. You can continue without adding anything here.</p>}
      {panels[step]}
      <div className="onboarding-actions">
        {step > 0 && <button className="button button-outline" disabled={pending} onClick={() => goTo(step - 1)}>Back</button>}
        {step < 4
          ? <button className="button button-primary" disabled={pending || (step === 0 && profile.movies.length !== 4)} onClick={() => goTo(step + 1)}>{step === 3 ? "Review profile" : "Continue"}</button>
          : <>
            <button className="button button-primary" disabled={pending} onClick={() => syncProfile("save")}>Save private profile</button>
            <button className="button button-outline" disabled={pending} onClick={save}>Save draft on this device</button>
          </>}
      </div>
      {pending && <p role="status">Connecting to your account…</p>}
      {status && <p role="status">{status}</p>}
      {accountRequired && <div><Link className="button button-outline" href="/account">Go to account</Link></div>}
    </section>
  );
}

const subscribe = () => () => {};

export function Onboarding({ letterboxdEnabled }: { letterboxdEnabled: boolean }) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return mounted ? <ProfileWizard letterboxdEnabled={letterboxdEnabled} /> : <p role="status">Loading profile builder…</p>;
}
