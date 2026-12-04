import type { Metadata } from "next";
import Link from "next/link";
import { CinematicProfile } from "../cinematic-profile";
import { Reveal } from "../scroll-motion";

export const metadata: Metadata = { title: "Cinematic Profile Preview" };

export default function PreviewPage() {
  return (
    <main id="main" className="shell section split preview flex-1" tabIndex={-1}>
      <Reveal as="div" className="section-copy" stagger>
        <h1>A profile in <em>four films.</em></h1>
        <p>See how four films and a good movie take can give someone a glimpse of your taste. Maya is a fictional example.</p>
        <Link href="/onboarding" className="button button-primary">Build your profile</Link>
      </Reveal>
      <CinematicProfile />
    </main>
  );
}
