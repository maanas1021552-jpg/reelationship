import type { Metadata } from "next";
import Link from "next/link";
import { DiscoveryDemo } from "./discovery-demo";

export const metadata: Metadata = { title: "Discovery Demo" };

export default function DiscoverPage() {
  return (
    <main id="main" className="shell section workspace discovery-workspace flex-1" tabIndex={-1}>
      <h1>Discover film people.</h1>
      <p className="workspace-intro">See how your movie taste lines up with fictional profiles. Switch between the sample profiles to try a mutual match.</p>
      <Link href="/onboarding" className="button button-outline discovery-link">Edit your movie profile</Link>
      <DiscoveryDemo />
    </main>
  );
}
