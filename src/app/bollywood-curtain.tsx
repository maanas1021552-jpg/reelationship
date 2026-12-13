"use client";

import { inView } from "motion";
import { useEffect, useRef } from "react";
import styles from "./site.module.css";

export function BollywoodCurtain() {
  const curtain = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = curtain.current;
    if (!element || !("IntersectionObserver" in window)) return;
    return inView(element, () => { element.dataset.open = "true"; }, { amount: 0.25 });
  }, []);

  return <div ref={curtain} className={styles.bollywoodCurtain} aria-hidden="true"><span /><span /></div>;
}
