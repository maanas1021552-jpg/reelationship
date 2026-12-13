"use client";

import { animate, inView, scroll } from "motion";
import { useEffect, useRef, type ReactNode } from "react";
import styles from "./site.module.css";

export function LandingMotion({ children }: { children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  const indicator = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const page = main.current;
    const progress = indicator.current;
    if (!page || !progress) return;

    const profile = page.querySelector<HTMLElement>(".sample-profile");
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const played = new Set<Element>();
    const animations: ReturnType<typeof animate>[] = [];
    const unbind: (() => void)[] = [];

    function stop() {
      unbind.splice(0).forEach((cleanup) => cleanup());
      animations.splice(0).forEach((animation) => animation.cancel());
      progress?.style.removeProperty("transform");
      profile?.style.removeProperty("--poster-zoom");
    }

    function start() {
      stop();
      if (!page || !progress || preference.matches) return;

      unbind.push(scroll((position, { y }) => {
        progress.style.transform = `scaleX(${y.scrollLength > 0 ? position : 0})`;
      }));

      if (profile) {
        unbind.push(scroll((position) => {
          profile.style.setProperty("--poster-zoom", String(1 + position * 0.1));
        }, { target: profile, offset: ["start 0.8", "end 0.25"] }));
      }

      if ("IntersectionObserver" in window) {
        const steps = Array.from(page.querySelectorAll("[data-reveal-steps] > li"));
        const targets = [...page.querySelectorAll("[data-reveal]"), ...steps].filter((target) => !played.has(target));
        unbind.push(inView(targets, (target) => {
          played.add(target);
          if (target.contains(document.activeElement)) return;
          const delay = Math.max(0, steps.indexOf(target)) * 0.065;
          animations.push(animate(target, { opacity: [0.82, 1], transform: ["translateY(16px)", "translateY(0)"] }, {
            duration: 0.5,
            delay,
            ease: [0.22, 1, 0.36, 1],
          }));
        }, { amount: 0.2 }));
      }
    }

    start();
    preference.addEventListener("change", start);
    return () => {
      preference.removeEventListener("change", start);
      stop();
    };
  }, []);

  return (
    <main id="main" className="flex-1" tabIndex={-1} ref={main}>
      <div ref={indicator} className={styles.progress} aria-hidden="true" />
      {children}
    </main>
  );
}
