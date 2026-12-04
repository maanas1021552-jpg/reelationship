"use client";

import { animate, inView } from "motion";
import { useEffect, useRef, useState, type ReactNode } from "react";

const looks = [
  { id: "cinema", name: "Cinema" },
  { id: "midnight", name: "Midnight" },
  { id: "matinee", name: "Matinee" },
] as const;

export function LandingInteractions({ children }: { children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  const [look, setLook] = useState<(typeof looks)[number]["id"]>("cinema");

  useEffect(() => {
    const root = main.current;
    if (!root || typeof IntersectionObserver === "undefined") return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Set<ReturnType<typeof animate>>();
    let stopObserving: (() => void) | undefined;

    function stop() {
      stopObserving?.();
      stopObserving = undefined;
      for (const animation of animations) animation.complete();
      animations.clear();
    }

    function watch() {
      stop();
      if (preference.matches || !root) return;
      stopObserving = inView(root.querySelectorAll("[data-reveal]"), (element) => {
        // Leave the page visible before hydration, and skip motion around keyboard focus.
        if (element.contains(document.activeElement)) return;
        const animation = animate(element, { opacity: [0.4, 1], y: [16, 0] }, { duration: 0.45, ease: "easeOut" });
        animations.add(animation);
        void animation.then(() => animations.delete(animation));
      }, { amount: 0.15 });
    }

    watch();
    preference.addEventListener("change", watch);
    return () => {
      preference.removeEventListener("change", watch);
      stop();
    };
  }, []);

  return (
    <main ref={main} id="main" className="landing flex-1" tabIndex={-1} data-look={look}>
      {process.env.NODE_ENV === "development" && (
        <div className="shell look-picker" role="group" aria-label="Preview a landing page look">
          {looks.map(({ id, name }) => (
            <button key={id} type="button" aria-pressed={look === id} onClick={() => setLook(id)}>{name}</button>
          ))}
        </div>
      )}
      {children}
    </main>
  );
}
