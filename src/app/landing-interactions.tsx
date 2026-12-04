"use client";

import { animate, scroll } from "motion";
import { useEffect, useRef, type ReactNode } from "react";

export function LandingHero({ children }: { children: ReactNode }) {
  const hero = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = hero.current;
    if (!section) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cleanups: (() => void)[] = [];

    function reset() {
      cleanups.forEach((cleanup) => cleanup());
      cleanups = [];
    }

    function syncMotion() {
      reset();
      if (!section || preference.matches) return;
      cleanups = Array.from(section.querySelectorAll("[data-film-frame]"), (frame, index) => {
        const lift = [10, -9, 8, -8][index];
        const depth = [5, -8, 7, -5][index];
        const animation = animate(frame, {
          transform: [`translateY(${lift}px) rotate(${lift / 6}deg)`, `translateY(${depth}px) rotate(0deg)`, "translateY(0) rotate(0deg)"],
        }, { ease: "linear", times: [0, 0.45, 1], autoplay: false });
        const unbind = scroll(animation, { target: section, offset: ["start start", "0.55 start"] });
        return () => {
          unbind();
          animation.cancel();
        };
      });
    }

    syncMotion();
    preference.addEventListener("change", syncMotion);
    return () => {
      preference.removeEventListener("change", syncMotion);
      reset();
    };
  }, []);

  return <section ref={hero} className="hero shell" aria-labelledby="hero-title">{children}</section>;
}
