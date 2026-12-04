"use client";

import { animate, inView, scroll } from "motion";
import { useEffect, useRef, useState, type ReactNode } from "react";

const looks = [
  { id: "poster-wall", name: "Poster Wall" },
  { id: "credits", name: "End Credits" },
  { id: "screening-room", name: "Screening Room" },
  { id: "cinema", name: "Cinema" },
  { id: "midnight", name: "Midnight" },
  { id: "matinee", name: "Matinee" },
] as const;

const isDesignPreview = process.env.NODE_ENV === "development";

export function LandingInteractions({ children }: { children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState(isDesignPreview ? 0 : 3);
  const look = looks[selected].id;

  useEffect(() => {
    const root = main.current;
    if (!root || typeof IntersectionObserver === "undefined") return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Set<ReturnType<typeof animate>>();
    let stopObserving: (() => void) | undefined;
    let stopProjection: (() => void) | undefined;

    function stop() {
      stopObserving?.();
      stopObserving = undefined;
      stopProjection?.();
      stopProjection = undefined;
      for (const animation of animations) animation.complete();
      animations.clear();
    }

    function watch() {
      stop();
      if (preference.matches || !root) return;

      const selector = look === "credits" ? "[data-reveal], [data-credit]" : "[data-reveal]";
      stopObserving = inView(root.querySelectorAll(selector), (element) => {
        if (element.contains(document.activeElement)) return;
        // Start from a visible frame so SSR and keyboard navigation can read the page.
        const offset = element.hasAttribute("data-credit") ? 10 : 16;
        const frames = look === "poster-wall" && element.classList.contains("landing-card")
          ? { opacity: [0.4, 1], scale: [0.96, 1], rotate: [-2, 0] }
          : { opacity: [0.4, 1], y: [offset, 0] };
        const animation = animate(element, frames, { duration: 0.45, ease: "easeOut" });
        animations.add(animation);
        void animation.then(() => animations.delete(animation));
      }, { amount: 0.15 });

      const screen = look === "screening-room" ? root.querySelector<HTMLElement>(".hero-projection > div") : null;
      const hero = root.querySelector<HTMLElement>(".hero");
      if (screen && hero) {
        const projection = animate(screen, { transform: ["scale(1)", "scale(1.09)"], opacity: [1, 0.4] }, { ease: "linear", autoplay: false });
        const unbind = scroll(projection, { target: hero, offset: ["start start", "end start"] });
        stopProjection = () => {
          unbind();
          projection.cancel();
        };
      }
    }

    watch();
    preference.addEventListener("change", watch);
    return () => {
      preference.removeEventListener("change", watch);
      stop();
    };
  }, [look]);

  function cycle(direction: number) {
    setSelected((current) => (current + direction + looks.length) % looks.length);
  }

  return (
    <main ref={main} id="main" className="landing flex-1" tabIndex={-1} data-look={look}>
      {isDesignPreview && (
        <div className="shell look-picker" role="group" aria-label="Preview a landing page look">
          <button type="button" onClick={() => cycle(-1)} aria-label="Previous look">←</button>
          <label htmlFor="landing-look">Landing look</label>
          <select id="landing-look" value={selected} onChange={(event) => setSelected(Number(event.target.value))}>
            {looks.map(({ id, name }, index) => <option key={id} value={index}>{name}</option>)}
          </select>
          <button type="button" onClick={() => cycle(1)} aria-label="Next look">→</button>
          <span className="sr-only" role="status">{looks[selected].name}</span>
        </div>
      )}
      {children}
    </main>
  );
}
