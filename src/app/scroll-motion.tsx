"use client";

import { animate, inView } from "motion";
import { useEffect, useRef, type ReactNode } from "react";

export function StepReveal({ children, className }: { children: ReactNode; className: string }) {
  const element = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const target = element.current;
    if (!target || !("IntersectionObserver" in window)) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let unobserve: (() => void) | undefined;
    let played = false;
    let animations: ReturnType<typeof animate>[] = [];

    function stop() {
      unobserve?.();
      animations.forEach((animation) => animation.cancel());
      animations = [];
    }

    function observe() {
      stop();
      if (!target || preference.matches || played) return;
      // A callback without an exit handler is observed once by Motion.
      unobserve = inView(target, () => {
        played = true;
        animations = Array.from(target.children, (item, index) =>
          animate(item, { opacity: [0.85, 1] }, {
            duration: 0.48,
            delay: index * 0.04,
            ease: [0.22, 1, 0.36, 1],
          }),
        );
      }, { amount: 0.2 });
    }

    observe();
    preference.addEventListener("change", observe);
    return () => {
      preference.removeEventListener("change", observe);
      stop();
    };
  }, []);

  return <ol ref={element} className={className}>{children}</ol>;
}
