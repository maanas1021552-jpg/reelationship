import type { Metadata } from "next";
import { Discovery } from "./discovery";
import styles from "./discovery.module.css";

export const metadata: Metadata = { title: "Discovery", robots: { index: false, follow: false } };

export default function DiscoverPage() {
  return (
    <main id="main" className={`shell section workspace flex-1 ${styles.workspace}`} tabIndex={-1}>
      <h1>Discovery</h1>
      <Discovery />
    </main>
  );
}
