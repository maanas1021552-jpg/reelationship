import type { Metadata } from "next";
import Link from "next/link";
import { CinematicProfile } from "../cinematic-profile";

export const metadata: Metadata = { title: "Cinematic Profile Preview" };

export default function PreviewPage() {
  return (
    <main id="main" className="shell section split preview flex-1" tabIndex={-1}>
      <div className="section-copy">
        <p className="eyebrow">Onboarding preview</p>
        <h1>Your cinematic <em>profile.</em></h1>
        <p>It starts with four favorite films. Your favorite genres and movie opinions give someone a little more to ask you about.</p>
        <p>This preview uses a fictional profile and films.</p>
        <div className="onboarding-actions">
          <Link href="/onboarding" className="button button-primary">Build your cinematic profile</Link>
          <Link href="/" className="button button-outline">Back to home</Link>
        </div>
      </div>
      <CinematicProfile />
    </main>
  );
}
