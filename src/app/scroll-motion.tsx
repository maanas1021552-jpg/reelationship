"use client";

import { animate, inView, scroll } from "motion";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

type RevealProps = {
  as: "article" | "div" | "h2" | "h3" | "ol";
  children: ReactNode;
  className?: string;
  id?: string;
  stagger?: boolean;
  "aria-label"?: string;
};

export function Reveal({ as: Tag, children, stagger = false, ...props }: RevealProps) {
  const element = useRef<HTMLElement | null>(null);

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
        const items = stagger ? Array.from(target.children) : [target];
        animations = items.filter((item) => !item.contains(document.activeElement)).map((item, index) =>
          animate(item, { opacity: [0, 1], transform: ["translateY(16px)", "translateY(0)"] }, {
            duration: 0.48,
            delay: Math.min(index * 0.04, 0.12),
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
  }, [stagger]);

  return <Tag {...props} ref={(node: HTMLElement | null) => { element.current = node; }} data-scroll-reveal={stagger ? "group" : "item"}>{children}</Tag>;
}

export function ScrollProgress() {
  const pathname = usePathname();
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const indicator = bar.current;
    if (!indicator) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let unbind: (() => void) | undefined;

    function watch() {
      unbind?.();
      if (!indicator) return;
      indicator.style.removeProperty("transform");
      if (!preference.matches) {
        unbind = scroll((progress, { y }) => {
          indicator.style.transform = `scaleX(${y.scrollLength > 0 ? progress : 0})`;
        });
      }
    }

    watch();
    preference.addEventListener("change", watch);
    return () => {
      preference.removeEventListener("change", watch);
      unbind?.();
    };
  }, [pathname]);

  return <div ref={bar} className="scroll-progress" aria-hidden="true" />;
}
