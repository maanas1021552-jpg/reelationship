import type { Metadata } from "next";
import Link from "next/link";
import { CinematicProfile } from "../cinematic-profile";

export const metadata: Metadata = { title: "Cinematic Profile Preview" };

export default function PreviewPage() {
  return (
    <main id="main" className="shell section split flex-1" tabIndex={-1}>
      <div className="section-copy">
        <h1>A profile in four films.</h1>
        <p>See how four films and a good movie take can give someone a glimpse of your taste. Maya is a fictional example.</p>
        <Link href="/onboarding" className="button button-primary">Build your profile</Link>
      </div>
      <CinematicProfile />
    </main>
  );
}
