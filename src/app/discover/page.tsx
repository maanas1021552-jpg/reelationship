import type { Metadata } from "next";
import Link from "next/link";
import { DiscoveryDemo } from "./discovery-demo";

export const metadata: Metadata = { title: "Discovery Demo" };

export default function DiscoverPage() {
  return (
    <main id="main" className="shell section onboarding flex-1" tabIndex={-1}>
      <h1>Discover <em>film people.</em></h1>
      <p className="taste-intro muted">A demo with fictional profiles. Try discovery as Maya, then switch to another profile to return a like.</p>
      <Link href="/onboarding" className="button button-outline discovery-link">Add movies to your profile</Link>
      <DiscoveryDemo />
    </main>
  );
}
