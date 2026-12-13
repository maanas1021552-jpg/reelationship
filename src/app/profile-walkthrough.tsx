"use client";

import Link from "next/link";
import { scroll } from "motion";
import { useEffect, useRef } from "react";
import { FavoriteFilms } from "./cinematic-profile";
import { ProfileCard } from "./profile-card";
import styles from "./site.module.css";

const steps = [
  {
    id: "favorites",
    heading: "Pick your four.",
    description: "Search for the films you love or import your top four from a Letterboxd export.",
  },
  {
    id: "preferences",
    heading: "Make it personal.",
    description: "Add a favorite genre, director, character, or a movie opinion you’ll happily defend.",
  },
  {
    id: "save",
    heading: "Save your profile.",
    description: "Save a draft in this browser or sign in to keep a private profile on your account.",
  },
] as const;

type Step = (typeof steps)[number]["id"];

const preferences = [
  { label: "Favorite director", value: "Howard Hawks" },
  { label: "Favorite genre", value: "Comedy" },
  { label: "Movie hot take", value: "“A great final scene can save a slow first act.”" },
];

function ProfilePreview({ step }: { step: Step }) {
  return (
    <div className={styles.walkthroughPreview} data-preview={step}>
      {step === "favorites" && <>
        <h4>Maya’s top four</h4>
        <FavoriteFilms />
      </>}
      {step === "preferences" && <>
        <h4>What Maya watches for</h4>
        <dl>
          {preferences.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </>}
      {step === "save" && <>
        <h4>Profile ready to save</h4>
        <dl>
          <div><dt>Browser draft</dt><dd>Keep a copy on this device</dd></div>
          <div><dt>Account profile</dt><dd>Sign in to save privately</dd></div>
        </dl>
      </>}
    </div>
  );
}

function ProfileAssembly() {
  return (
    <ProfileCard
      label="Sample profile"
      title="Maya, 28"
      titleAs="h4"
      badge={<span className={`${styles.profileBadge} ${styles.assemblyPrivate}`}>Private profile</span>}
    >
      <FavoriteFilms />
      <dl className={styles.assemblyPreferences}>
        {preferences.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd><span>{value}</span></dd>
          </div>
        ))}
      </dl>
      <div className={styles.assemblySave}>
        <strong>Ready to save</strong>
        <span>Keep a device draft or save privately to your account.</span>
      </div>
      <div className={styles.assemblyProgress}><span /></div>
    </ProfileCard>
  );
}

export function ProfileWalkthrough() {
  const container = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const previewStage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = container.current;
    const track = list.current;
    const stage = previewStage.current;
    if (!element || !track || !stage) return;
    const rows = Array.from(track.children);
    const transitions = rows.slice(1);
    const desktop = window.matchMedia("(min-width: 901px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)");
    let unbind: (() => void) | undefined;
    let current = 0;

    function configure() {
      if (!element || !stage) return;
      unbind?.();
      if (!desktop.matches) {
        delete element.dataset.pinned;
        return;
      }

      element.dataset.pinned = "true";
      unbind = scroll(() => {
        const readingLine = window.innerHeight * 0.48;
        let position = 0;

        for (const row of transitions) {
          const { top, height } = row.getBoundingClientRect();
          const halfFade = Math.min(100, height * 0.3);
          const progress = Math.max(0, Math.min(1, (readingLine - top + halfFade) / (halfFade * 2)));
          position += progress * progress * (3 - 2 * progress);
        }

        stage.style.setProperty("--profile-taste", String(Math.min(1, position)));
        stage.style.setProperty("--profile-save", String(Math.max(0, position - 1)));
        stage.style.setProperty("--profile-progress", String((1 + position) / steps.length));

        const next = Math.round(position);
        if (next !== current) {
          rows[current].setAttribute("data-current", "false");
          rows[next].setAttribute("data-current", "true");
          current = next;
        }
      }, { target: element });
    }

    configure();
    desktop.addEventListener("change", configure);
    return () => {
      desktop.removeEventListener("change", configure);
      unbind?.();
    };
  }, []);

  return (
    <div className={styles.walkthrough} ref={container}>
      <ol ref={list} className={styles.walkthroughSteps}>
        {steps.map(({ id, heading, description }, index) => (
          <li key={id} data-profile-step={id} data-current={index === 0}>
            <div className={styles.stepCopy}>
              <span className={styles.stepNumber} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <h3>{heading}</h3>
              <p>{description}</p>
              {id === "save" && <Link className="button button-primary" href="/onboarding">Build your profile</Link>}
            </div>
            <div className={styles.inlinePreview} data-reveal>
              <ProfilePreview step={id} />
            </div>
          </li>
        ))}
      </ol>
      <div className={styles.previewStage} ref={previewStage} aria-hidden="true">
        <ProfileAssembly />
      </div>
    </div>
  );
}
