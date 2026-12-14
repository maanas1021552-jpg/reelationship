"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { profileLooks } from "@/lib/profile-looks";
import { MoviePoster } from "../movie-poster";
import { ProfileCard } from "../profile-card";
import { ProfileLookReveal } from "../profile-look-reveal";
import { displayDiscoveryCard, loadDiscovery, updateDiscovery } from "./actions";
import styles from "./discovery.module.css";
import type { DiscoveryCandidate, DiscoveryResult, DiscoveryState } from "./types";

type FormControls = { submit: (form: FormData) => void; pending: boolean };

function ProfileFilms({ card }: { card: DiscoveryCandidate }) {
  const look = profileLooks(card.movies, [])[0];
  const element = useRef<HTMLDivElement>(null);
  const { id, exposure } = card;

  useEffect(() => {
    if (!element.current || !exposure || !("IntersectionObserver" in window)) return;
    let visible = false;
    let recorded = false;

    function recordIfVisible() {
      if (!visible || recorded || document.visibilityState !== "visible" || !exposure) return;
      recorded = true;
      void displayDiscoveryCard(exposure, id).catch(() => { recorded = false; });
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.5;
      recordIfVisible();
    }, { threshold: 0.5 });
    observer.observe(element.current);
    document.addEventListener("visibilitychange", recordIfVisible);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", recordIfVisible);
    };
  }, [exposure, id]);

  return (
    <div ref={element}>
      <ProfileCard label="Top four films" title={card.name} look={look}>
        <div className={styles.filmStage}>
          <ol className={`sample-film-strip ${styles.posters}`} aria-label={`${card.name}’s four favorite films`}>
            {card.movies.map((movie) => (
              <li key={movie.id}>
                <MoviePoster movie={movie} />
                <p>{movie.title}</p>
                {movie.year && <span>{movie.year}</span>}
              </li>
            ))}
          </ol>
          {look && <ProfileLookReveal technique={look.technique} />}
        </div>
        {card.genres.length > 0 && <p className={styles.genres}>{card.genres.map(({ name }) => name).join(" · ")}</p>}
      </ProfileCard>
    </div>
  );
}

function SafetyOptions({ id, submit, pending }: FormControls & { id: string }) {
  return (
    <details className={styles.safety}>
      <summary>Block or report</summary>
      <p>Blocking hides both profiles from each other and removes any existing match.</p>
      <form action={submit}>
        <input type="hidden" name="card" value={id} />
        <button className="button button-outline" name="intent" value="block" disabled={pending}>Block profile</button>
      </form>
      <form action={submit} className={`movie-search ${styles.report}`}>
        <input type="hidden" name="card" value={id} />
        <label>
          Report reason
          <select name="reason" defaultValue="" required>
            <option value="" disabled>Select a reason</option>
            <option value="harassment">Harassment</option>
            <option value="inappropriate">Inappropriate profile</option>
            <option value="impersonation">Impersonation</option>
            <option value="other">Something else</option>
          </select>
        </label>
        <button className="button button-outline" name="intent" value="report" disabled={pending}>Report and block</button>
      </form>
    </details>
  );
}

function ActiveDiscovery({ state, submit, pending }: FormControls & { state: Extract<DiscoveryState, { status: "active" }> }) {
  const { candidate, matches, self } = state;
  return (
    <>
      <div className={styles.toolbar}>
        <details className={styles.visibility}>
          <summary>Discovery visibility</summary>
          <p>You’re visible as <strong>{self.name}</strong>. Pausing hides you from discovery and matches until you rejoin.</p>
          <form action={submit}>
            <button className="button button-outline" name="intent" value="pause" disabled={pending}>Pause discovery</button>
          </form>
        </details>
        <form action={submit}>
          <button className="button button-outline" name="intent" value="refresh" disabled={pending}>Refresh</button>
        </form>
      </div>
      <div className={styles.feed}>
        <section className={styles.queue} aria-labelledby="discover-people">
          <h2 id="discover-people">Discover people</h2>
          {candidate ? (
            <div key={candidate.id} className={styles.featured}>
              <ProfileFilms card={candidate} />
              {candidate.alignment && (
                <div className={styles.alignment}>
                  <p><strong>{candidate.alignment.label}</strong> in film taste</p>
                  {candidate.shared.length > 0 && <p>You share {candidate.shared.join(", ")}.</p>}
                </div>
              )}
              <form action={submit} className={`movie-search ${styles.likeForm}`}>
                <input type="hidden" name="card" value={candidate.id} />
                {candidate.exposure && <input type="hidden" name="exposure" value={candidate.exposure} />}
                <label htmlFor="like-film">Like a specific film (optional)</label>
                <select id="like-film" name="film" defaultValue="">
                  <option value="">Choose a film</option>
                  {candidate.movies.map((movie) => <option key={movie.id} value={movie.id}>{movie.title}</option>)}
                </select>
                <div className="onboarding-actions">
                  <button className="button button-outline" name="intent" value="pass" disabled={pending}>Pass</button>
                  <button className="button button-primary" name="intent" value="like" disabled={pending}>Like profile</button>
                </div>
              </form>
              <SafetyOptions id={candidate.id} submit={submit} pending={pending} />
            </div>
          ) : <p className={styles.empty}>You’ve seen everyone available right now. Come back as more invited people opt in.</p>}
        </section>
        <section className={styles.matches} aria-labelledby="discovery-matches">
          <h2 id="discovery-matches">Matches</h2>
          {matches.length === 0 ? <p className={styles.empty}>When two people like each other, they appear here.</p> : (
            <ul>
              {matches.map((match) => (
                <li key={match.id}>
                  <h3>{match.name}</h3>
                  <p>{match.movies.map(({ title }) => title).join(" · ")}</p>
                  <Link className="button button-outline" href={`/messages?with=${match.id}`} aria-label={`Open chat with ${match.name}`}>Open chat</Link>
                  <SafetyOptions id={match.id} submit={submit} pending={pending} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

const gates = {
  "sign-in": { title: "Sign in to discovery", description: "Discovery is open to invited accounts.", href: "/account", action: "Go to account" },
  invite: { title: "Discovery is invite-only", description: "Accounts added to the beta can choose to join discovery here." },
  ineligible: { title: "This account can’t join discovery", description: "An account with a confirmed email and 18+ attestation is required." },
  profile: { title: "Save your top four", description: "Save a private profile with four films, then return here to join discovery.", href: "/onboarding?review=1", action: "Open profile builder" },
  unavailable: { title: "Discovery is unavailable", description: "Refresh to try again." },
} as const;

function DiscoveryGate({ status }: { status: keyof typeof gates }) {
  const gate = gates[status];
  return (
    <section className={`workspace-panel ${styles.gate}`} aria-labelledby="discovery-gate">
      <h2 id="discovery-gate">{gate.title}</h2>
      <p>{gate.description}</p>
      {"href" in gate && <Link className={`button button-primary ${styles.action}`} href={gate.href}>{gate.action}</Link>}
    </section>
  );
}

export function Discovery() {
  const [initial, setInitial] = useState<DiscoveryResult>();
  const [result, submit, pending] = useActionState(updateDiscovery, null);
  const actionStatus = useRef<HTMLParagraphElement>(null);
  const current = result ?? initial;
  const state = current?.state;

  useEffect(() => {
    let active = true;
    loadDiscovery().then(
      (next) => { if (active) setInitial(next); },
      () => { if (active) setInitial({ state: { status: "unavailable" } }); },
    );
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (result?.message) actionStatus.current?.focus();
  }, [result]);

  if (!state) return <p className="workspace-status" role="status">Loading discovery…</p>;

  return (
    <>
      {result?.message && <p ref={actionStatus} tabIndex={-1} className={styles.status} role="status">{result.message}</p>}
      {state.status === "active" ? <ActiveDiscovery state={state} submit={submit} pending={pending} /> : state.status === "ready" ? (
        <section className={`workspace-panel ${styles.gate}`} aria-labelledby="discovery-join">
          <h2 id="discovery-join">Join the discovery beta</h2>
          <p>Other participating accounts can see your display name, saved top four films, and selected genres. Saving changes to your films or genres updates what they see. You can pause sharing any time.</p>
          <form action={submit} className="movie-search">
            <input type="hidden" name="intent" value="join" />
            <label htmlFor="discovery-name">Display name</label>
            <input id="discovery-name" name="name" maxLength={40} defaultValue={state.name} required />
            <label className={styles.consent}>
              <input name="consent" type="checkbox" required /> I agree to share these details with people in discovery.
            </label>
            <button className={`button button-primary ${styles.action}`} disabled={pending}>Join discovery</button>
          </form>
        </section>
      ) : <DiscoveryGate status={state.status} />}
      {typeof current?.measurement === "boolean" && (
        <details className={`workspace-panel ${styles.gate} ${styles.safety}`}>
          <summary>Discovery measurement</summary>
          <p>Help us evaluate film recommendations. When both people opt in, we measure which suggestions are seen and acted on using numeric film-taste overlap. Turning this off removes measurement rows involving your account.</p>
          <form action={submit}>
            <button className="button button-outline" name="intent" value={current.measurement ? "stop-measurement" : "share-measurement"} disabled={pending}>
              {current.measurement ? "Turn off measurement" : "Opt in to measurement"}
            </button>
          </form>
        </details>
      )}
    </>
  );
}
