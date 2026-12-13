import type { Metadata } from "next";
import Link from "next/link";
import { Comparison } from "./comparison";

export const metadata: Metadata = { title: "Compare Film Tastes" };

export default function CompatibilityPage() {
  return (
    <main id="main" className="shell section workspace compatibility-workspace flex-1" tabIndex={-1}>
      <h1>Compare film tastes.</h1>
      <p className="workspace-intro">Compare two fictional profiles. Their shared genres set the scene.</p>
      <Comparison />
      <Link href="/onboarding" className="button button-outline workspace-cta">Build your profile</Link>
    </main>
  );
}
