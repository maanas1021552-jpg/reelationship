import type { CSSProperties, ReactNode } from "react";
import type { ProfileLook } from "@/lib/profile-looks";
import backdropStyles from "./profile-backdrop.module.css";
import styles from "./site.module.css";

export function ProfileCard({
  label,
  title,
  titleAs: Title = "h3",
  badge,
  look,
  children,
}: {
  label: string;
  title: string;
  titleAs?: "h3" | "h4";
  badge?: ReactNode;
  look?: ProfileLook;
  children: ReactNode;
}) {
  return (
    <article
      className={styles.profileAssembly}
      aria-label={label}
      data-profile-theme={look?.technique}
      style={look ? {
        "--movie-frame": look.frame,
        "--look-accent": look.accent,
        "--look-duration": `${look.duration}ms`,
        "--look-tilt": `${look.tilt}deg`,
        "--look-center": `${50 + look.tilt / 1.5}%`,
        "--look-image": look.backdrop ? `url("https://image.tmdb.org/t/p/w780${look.backdrop}")` : undefined,
        "--look-image-position": look.backdropPosition,
      } as CSSProperties : undefined}
    >
      {look && <div className={backdropStyles.backdrop} data-technique={look.technique} aria-hidden="true" />}
      <header className={styles.assemblyHeader}>
        <div><p>{label}</p><Title>{title}</Title></div>
        {badge}
      </header>
      {children}
    </article>
  );
}
