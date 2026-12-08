import type { Metadata } from "next";
import Link from "next/link";
import { Comparison } from "./comparison";

export const metadata: Metadata = { title: "Compare Film Tastes" };

export default function CompatibilityPage() {
  return (
    <main id="main" className="shell section onboarding flex-1" tabIndex={-1}>
      <h1>Compare <em>film tastes.</em></h1>
      <p className="taste-intro muted">Try two fictional profiles and see where their preferences overlap. The meter shows how closely their movie tastes overlap.</p>
      <Comparison />
      <Link href="/discover" className="button button-outline discovery-link">Try discovery demo</Link>
    </main>
  );
}
