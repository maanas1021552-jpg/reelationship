"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { bollywoodFilms } from "@/lib/bollywood";
import { chooseProfileLook, needsProfileBackdrop, profileLooks, type ProfileLook } from "@/lib/profile-looks";
import { letterboxdUsername } from "@/lib/letterboxd-import";
import { parseDraft, readDraftText, saveDraft } from "@/lib/profile-draft";
import type { RatedFilm } from "@/lib/ratings-taste";
import { ProfileCard } from "../profile-card";
import { ProfileLookReveal } from "../profile-look-reveal";
import styles from "../site.module.css";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition, type FormEvent, type ReactNode } from "react";
import { loadProfile, saveProfile } from "./profile-actions";
import { RatingsPreview } from "./ratings-preview";
import type { Character, Choice, Credits, Movie, Profile } from "./types";

const steps = ["Top four films", "Favorite genres", "Characters and directors", "Movie prompts", "Review"];
const reviewStep = steps.length - 1;
const emptyProfile: Profile = { movies: [], genres: [], characters: [], directors: [], hotTake: "", movieNight: "" };
const archivePosters: Partial<Record<number, string>> = {
  3085: "/posters/friday.jpg",
  961: "/posters/general.jpg",
  10331: "/posters/night.jpg",
  10098: "/posters/kid.jpg",
};

function useMovieData<T>() {
  const [data, setData] = useState<T>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [retryAt, setRetryAt] = useState(0);

  async function load(params: Record<string, string>, endpoint = "/api/movies") {
    if (Date.now() < retryAt) {
      setData(undefined);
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

function Poster({ movie, eager = false }: { movie: Movie; eager?: boolean }) {
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const artwork = movie.artwork;
  const tmdb = typeof movie.poster === "string" && /^\/[\w-]+\.(jpe?g|png|webp)$/i.test(movie.poster)
    ? `https://image.tmdb.org/t/p/w342${movie.poster}` : undefined;
  const commons = artwork && typeof artwork.src === "string" &&
    /^https:\/\/(?:thumb|upload)\.wikimedia\.org\/wikipedia\/commons\//.test(artwork.src) &&
    typeof artwork.source === "string" && artwork.source.startsWith("https://commons.wikimedia.org/wiki/File:");
  const src = [tmdb, archivePosters[movie.id], commons ? artwork.src : undefined]
    .find((source) => source && !failedSources.includes(source));
  const logo = commons && src === artwork.src && artwork.kind === "logo";
  return (
    <div className="movie-artwork">
      <div className={`onboarding-poster${logo ? " onboarding-poster-logo" : ""}`} aria-hidden="true">
        {src ? (
          <Image
            src={src}
            width={342}
            height={513}
            alt=""
            loading={eager ? "eager" : "lazy"}
            unoptimized
            onError={() => setFailedSources((previous) => [...previous, src])}
          />
        ) : <span>{movie.title}</span>}
      </div>
      {commons && src === artwork.src && (
        <a className="movie-artwork-credit" href={artwork.source} title={artwork.credit} target="_blank" rel="noreferrer">{artwork.credit}</a>
      )}
    </div>
  );
}

function MovieTitle({ movie }: { movie: Movie }) {
  return <span>{movie.title} <span className="muted">({movie.year || "year unavailable"})</span></span>;
}

function LetterboxdImporter({ hasMovies, enabled, update, genres, updateGenres }: {
  hasMovies: boolean;
  enabled: boolean;
  update: (movies: Movie[]) => void;
  genres: Choice[];
  updateGenres: (genres: Choice[]) => void;
}) {
  const [profile, setProfile] = useState("");
  const [notice, setNotice] = useState("");
  const username = letterboxdUsername(profile);
  const [archivePending, setArchivePending] = useState(false);
  const [archiveError, setArchiveError] = useState("");
  const [archiveName, setArchiveName] = useState("");
  const [dragging, setDragging] = useState(false);
  const [ratings, setRatings] = useState<RatedFilm[] | null>(null);
  const [showFavorites, setShowFavorites] = useState(true);
  const archiveInput = useRef<HTMLInputElement>(null);
  type Import = { selections: { title: string; year: string; movie: Movie | null }[] };
  const lookup = useMovieData<Import>();
  const pending = archivePending || lookup.pending;
  const selections = !showFavorites || archivePending || archiveError ? [] : lookup.data?.selections ?? [];
  const movies = [...new Map(selections.flatMap(({ movie }) => movie ? [[movie.id, movie] as const] : [])).values()];

  async function importArchive(file: File) {
    if (pending) return;
    setNotice("");
    setArchiveError("");
    setArchiveName("");
    setArchivePending(true);
    setRatings(null);
    setShowFavorites(false);
    try {
      if (file.size > 20_000_000) throw new Error("Choose a Letterboxd ZIP smaller than 20 MB.");
      const { readLetterboxdExport } = await import("@/lib/letterboxd-export");
      const result = readLetterboxdExport(new Uint8Array(await file.arrayBuffer()));
      setArchiveName(file.name);
      setRatings(result.ratings);
      if (result.favorites.length) {
        setShowFavorites(true);
        await lookup.load({ mode: "letterboxd-export", films: JSON.stringify(result.favorites) });
      } else {
        setNotice("This export has no pinned favorites. You can still explore your ratings below.");
      }
    } catch (error) {
      setArchiveError(error instanceof Error ? error.message : "Could not read this Letterboxd ZIP.");
    } finally {
      setArchivePending(false);
    }
  }

  return (
    <details className="letterboxd-import">
      <summary>Link Letterboxd</summary>
      {enabled && <form className="movie-search" onSubmit={(event) => {
        event.preventDefault();
        if (pending || !username) return;
        setNotice("");
        setArchiveError("");
        setShowFavorites(true);
        void lookup.load({ profile: username }, "/api/letterboxd");
      }}>
        <label htmlFor="letterboxd-profile">Letterboxd username</label>
        <div className="onboarding-actions">
          <input id="letterboxd-profile" type="search" value={profile} maxLength={200} required onChange={(event) => setProfile(event.target.value)} />
          <button className="button button-outline" disabled={pending || !username}>Find favorites</button>
        </div>
      </form>}
      <ol className="letterboxd-export">
        <li className="letterboxd-export-step">
          <div className="letterboxd-step-heading"><span aria-hidden="true">1</span><h3>Get your ZIP</h3></div>
          <p>On a desktop browser, sign in to Letterboxd and click <strong>Export Data</strong>.</p>
          <a className="button button-primary" href="https://letterboxd.com/user/exportdata/" target="_blank" rel="noreferrer">Open Letterboxd export <span aria-hidden="true">↗</span></a>
        </li>
        <li className="letterboxd-export-step">
          <div className="letterboxd-step-heading"><span aria-hidden="true">2</span><h3>Import the download</h3></div>
          <button
            className="letterboxd-drop"
            data-dragging={dragging}
            type="button"
            disabled={pending}
            onClick={() => archiveInput.current?.click()}
            onDragOver={(event) => {
              if (!event.dataTransfer.types.includes("Files")) return;
              event.preventDefault();
              if (!pending) setDragging(true);
            }}
            onDragLeave={(event) => {
              if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              const file = event.dataTransfer.files[0];
              if (file) void importArchive(file);
            }}
          >
            <strong>{pending ? "Reading your ZIP…" : archiveName ? "Choose another ZIP" : "Choose ZIP or drop it here"}</strong>
            <span>{archiveName || "Use the downloaded ZIP as-is"}</span>
          </button>
          <input ref={archiveInput} type="file" accept=".zip,application/zip" disabled={pending} hidden aria-label="Letterboxd ZIP" onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void importArchive(file);
          }} />
        </li>
      </ol>
      {pending && <p role="status">Finding favorite films…</p>}
      {(archiveError || (showFavorites && lookup.error)) && <p role="alert">{archiveError || lookup.error}</p>}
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
      {ratings && (ratings.length ? <RatingsPreview ratings={ratings} genres={genres} updateGenres={updateGenres} /> : <p className="muted">This export has no usable film ratings.</p>)}
    </details>
  );
}

function MoviePicker({ movies, update, letterboxdEnabled, genres, updateGenres }: {
  movies: Movie[];
  update: (movies: Movie[]) => void;
  letterboxdEnabled: boolean;
  genres: Choice[];
  updateGenres: (genres: Choice[]) => void;
}) {
  const [query, setQuery] = useState("");
  const search = useMovieData<{ movies: Movie[] }>();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim() && !search.pending) void search.load({ q: query.trim() });
  }

  return (
    <>
      <p aria-live="polite">{movies.length} of 4 films selected</p>
      {movies.length > 0 && <ol className={`movie-options ${styles.selectedMovies}`}>
        {movies.map((movie) => (
          <li key={movie.id}>
            <MovieTitle movie={movie} />
            <button type="button" className="button button-outline" onClick={() => update(movies.filter(({ id }) => id !== movie.id))} aria-label={`Remove ${movie.title}`}>Remove</button>
          </li>
        ))}
      </ol>}
      <LetterboxdImporter hasMovies={movies.length > 0} enabled={letterboxdEnabled} update={update} genres={genres} updateGenres={updateGenres} />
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
      {movies.length < 4 && (
        <section className={styles.starterFilms} aria-labelledby="bollywood-picks">
          <h3 id="bollywood-picks">Bollywood picks</h3>
          <ul>
            {bollywoodFilms.map((movie) => {
              const selected = movies.some(({ id }) => id === movie.id);
              return (
                <li key={movie.id}>
                  <button
                    type="button"
                    className="button button-outline"
                    disabled={selected}
                    onClick={() => update([...movies, movie])}
                    aria-label={selected ? `${movie.title}, selected` : `Add ${movie.title}`}
                  >
                    {movie.title}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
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

function ProfileEditorPreview({ profile, reviewing, look, nextLook }: {
  profile: Profile;
  reviewing: boolean;
  look?: ProfileLook;
  nextLook?: () => void;
}) {
  const details = [
    ["Genres", profile.genres.map(({ name }) => name).join(", ")],
    ["Directors", profile.directors.map(({ name }) => name).join(", ")],
    ["My movie hot take", profile.hotTake.trim()],
    ["Characters", profile.characters.map(({ name }) => name).join(", ")],
    ["My ideal movie night", profile.movieNight.trim()],
  ].filter(([, value], index) => value || (!reviewing && index < 3));

  return (
    <ProfileCard
      label={reviewing ? "Profile review" : "Live profile preview"}
      title="Your top four"
      look={look}
      badge={<span className={styles.profileBadge}>{profile.movies.length} of 4 films</span>}
    >
      <div className={styles.editorFilmStage}>
        <ol className={styles.editorPosters} aria-label="Your top four films">
          {Array.from({ length: 4 }, (_, index) => {
            const movie = profile.movies[index];
            return (
              <li key={index}>
                {movie ? (
                  <div key={movie.id} className={styles.editorPosterEntry}>
                    <Poster movie={movie} eager />
                    <p>{movie.title}</p>
                    <span>{movie.year}</span>
                  </div>
                ) : (
                  <div className={styles.editorEmptyPoster} aria-label={`Film slot ${index + 1} is empty`}>
                    <span aria-hidden="true">{index + 1}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {look && <ProfileLookReveal key={look.key} technique={look.technique} />}
      </div>
      {details.length > 0 && (
        <dl className={`${styles.assemblyPreferences} ${styles.editorPreferences}`}>
          {details.map(([label, value]) => (
            <div key={label} data-filled={Boolean(value)}>
              <dt>{label}</dt>
              <dd>{value ? <span>{value}</span> : <span className="sr-only">Not added yet</span>}</dd>
            </div>
          ))}
        </dl>
      )}
      {look && (
        <div className={styles.profileLookControls}>
          <p aria-live="polite">Inspired by <span>{look.title}</span></p>
          {nextLook && <button type="button" onClick={nextLook}>Next look</button>}
        </div>
      )}
      {reviewing && (
        <div className={styles.profileReviewNote}>
          <strong>Ready to save</strong>
          <span>Keep a draft on this device or save privately to your account.</span>
        </div>
      )}
    </ProfileCard>
  );
}

type OnboardingOptions = { letterboxdEnabled: boolean; tmdbEnabled: boolean };

function ProfileWizard({ letterboxdEnabled, tmdbEnabled }: OnboardingOptions) {
  const router = useRouter();
  const resumeReview = useSearchParams().get("review") === "1";
  const [profile, setProfile] = useState(() => parseDraft(readDraftText()) ?? emptyProfile);
  const [step, setStep] = useState(() => resumeReview && profile.movies.length === 4 ? reviewStep : 0);
  const [status, setStatus] = useState("");
  const [accountRequired, setAccountRequired] = useState(false);
  const [pending, startTransition] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const looks = profileLooks(profile.movies, profile.directors);
  const lookKeys = looks.map(({ key }) => key);
  const [selection, setSelection] = useState(() => ({ keys: lookKeys, active: looks.at(0)?.key }));
  if (lookKeys.length !== selection.keys.length || lookKeys.some((key, index) => key !== selection.keys[index])) {
    setSelection({ keys: lookKeys, active: chooseProfileLook(looks, selection.keys, selection.active) });
  }
  const activeIndex = looks.findIndex(({ key }) => key === selection.active);
  const activeLook = looks[activeIndex];
  const catalogIds = profile.movies.filter((movie) =>
    movie.originalHindi === undefined ||
    (!movie.poster && (tmdbEnabled || movie.artwork === undefined)) ||
    (tmdbEnabled && needsProfileBackdrop(movie)))
    .map(({ id }) => id).join(",");

  useEffect(() => {
    if (!catalogIds) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ mode: "artwork", ids: catalogIds });
    void fetch(`/api/movies?${params}`, { signal: controller.signal }).then(async (response) => {
      if (!response.ok) return;
      const { movies }: { movies: Movie[] } = await response.json();
      const byId = new Map(movies.map((movie) => [movie.id, movie]));
      if (controller.signal.aborted) return;
      setProfile((current) => ({
        ...current,
        movies: current.movies.map((movie) => {
          const fresh = byId.get(movie.id);
          if (!fresh) return movie;
          return {
            ...movie,
            originalHindi: movie.originalHindi ?? fresh.originalHindi,
            poster: movie.poster || fresh.poster,
            backdrop: movie.backdrop === undefined ? fresh.backdrop ?? null : movie.backdrop,
            artwork: movie.artwork === undefined && !movie.poster ? fresh.artwork ?? null : movie.artwork,
          };
        }),
      }));
    }).catch(() => { /* Keep the existing selection if catalog data is unavailable. */ });
    return () => controller.abort();
  }, [catalogIds]);

  function update(patch: Partial<Profile>) {
    setProfile((current) => ({ ...current, ...patch }));
    setStatus("");
  }

  function goTo(next: number) {
    setStep(next);
    setStatus("");
    setAccountRequired(false);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function saveBrowserDraft() {
    try {
      saveDraft(profile);
      setStatus("Profile draft saved in this browser.");
      return true;
    } catch {
      setStatus("This browser could not save your profile draft.");
      return false;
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
          goTo(reviewStep);
        }
        setStatus(result.message);
        setAccountRequired(Boolean(result.accountRequired));
      } catch {
        setStatus("Could not reach your account. Please try again.");
      }
    });
  }

  const panels: ReactNode[] = [
    <MoviePicker
      key="movies"
      movies={profile.movies}
      genres={profile.genres}
      letterboxdEnabled={letterboxdEnabled}
      update={(movies) => update({ movies })}
      updateGenres={(genres) => update({ genres })}
    />,
    <GenrePicker key="genres" selected={profile.genres} update={(genres) => update({ genres })} />,
    <CreditPicker key="credits" profile={profile} update={update} />,
    <div key="prompts" className="movie-search">
      <label htmlFor="hot-take">My movie hot take</label>
      <textarea id="hot-take" rows={3} maxLength={280} value={profile.hotTake} onChange={(event) => update({ hotTake: event.target.value })} />
      <label htmlFor="movie-night">My ideal movie night</label>
      <textarea id="movie-night" rows={3} maxLength={280} value={profile.movieNight} onChange={(event) => update({ movieNight: event.target.value })} />
    </div>,
  ];

  return (
    <div className={styles.profileEditor}>
      <div id="profile-preview" className={styles.editorPreview} tabIndex={-1}>
        <ProfileEditorPreview
          profile={profile}
          reviewing={step === reviewStep}
          look={activeLook}
          nextLook={looks.length > 1
            ? () => setSelection({ keys: lookKeys, active: looks[(activeIndex + 1) % looks.length].key })
            : undefined}
        />
      </div>
      <section aria-labelledby="onboarding-step" className={`workspace-panel ${styles.editorControls}`}>
        <div className="onboarding-progress">
          <p className="step-count" id="profile-step-count">Step {step + 1} of {steps.length}</p>
          <progress value={step + 1} max={steps.length} aria-label="Profile setup progress" aria-describedby="profile-step-count" />
        </div>
        <h2 id="onboarding-step" ref={heading} tabIndex={-1}>{steps[step]}</h2>
        {step === 0 && <p className="muted">Pick four films in the order you want them to appear.</p>}
        {step === 0 && <div className="onboarding-actions">
          <button className="button button-outline" disabled={pending} onClick={() => syncProfile("load")}>Load saved profile</button>
        </div>}
        {step > 0 && step < reviewStep && <p className="muted">Optional. You can continue without adding anything here.</p>}
        {step === reviewStep && <p className="muted">Check your films and preferences before saving.</p>}
        {panels[step]}
        {activeLook && step !== reviewStep && (
          <a className={`button button-outline ${styles.mobilePreviewLink}`} href="#profile-preview">View your profile preview</a>
        )}
        <div className="onboarding-actions">
          {step > 0 && <button className="button button-outline" disabled={pending} onClick={() => goTo(step - 1)}>Back</button>}
          {step < reviewStep
            ? <button className="button button-primary" disabled={pending || (step === 0 && profile.movies.length !== 4)} onClick={() => goTo(step + 1)}>{step + 1 === reviewStep ? "Review profile" : "Continue"}</button>
            : <>
              <button className="button button-primary" disabled={pending} onClick={() => syncProfile("save")}>Save private profile</button>
              <button className="button button-outline" disabled={pending} onClick={saveBrowserDraft}>Save draft on this device</button>
            </>}
        </div>
        {pending && <p role="status">Connecting to your account…</p>}
        {status && <p role="status">{status}</p>}
        {accountRequired && (
          <div>
            {step === reviewStep ? (
              <button className="button button-outline" type="button" onClick={() => {
                if (saveBrowserDraft()) router.push("/account");
              }}>Save draft and go to account</button>
            ) : <Link className="button button-outline" href="/account">Go to account</Link>}
          </div>
        )}
      </section>
    </div>
  );
}

const subscribe = () => () => {};

export function Onboarding(options: OnboardingOptions) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return mounted ? <ProfileWizard {...options} /> : <p className="workspace-status" role="status">Loading profile builder…</p>;
}
