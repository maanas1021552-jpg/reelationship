"use client";

import { inView } from "motion";
import { useEffect, useRef } from "react";
import type { ProfileLook } from "@/lib/profile-looks";
import styles from "./profile-look.module.css";

export function ProfileLookReveal({ technique }: { technique: ProfileLook["technique"] }) {
  const reveal = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = reveal.current;
    if (!element || !("IntersectionObserver" in window)) return;
    return inView(element, () => { element.dataset.open = "true"; }, { amount: 0.25 });
  }, []);

  return (
    <div ref={reveal} className={styles.reveal} data-technique={technique} aria-hidden="true">
      <span />
      <span />
    </div>
  );
}
