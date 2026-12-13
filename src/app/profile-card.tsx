import type { ReactNode } from "react";
import { BollywoodCurtain } from "./bollywood-curtain";
import styles from "./site.module.css";

export function ProfileCard({
  label,
  title,
  titleAs: Title = "h3",
  badge,
  bollywood = false,
  children,
}: {
  label: string;
  title: string;
  titleAs?: "h3" | "h4";
  badge?: ReactNode;
  bollywood?: boolean;
  children: ReactNode;
}) {
  return (
    <article className={styles.profileAssembly} aria-label={label} data-profile-theme={bollywood ? "bollywood" : undefined}>
      <header className={styles.assemblyHeader}>
        <div><p>{label}</p><Title>{title}</Title></div>
        {badge}
      </header>
      {children}
      {bollywood && <BollywoodCurtain />}
    </article>
  );
}
