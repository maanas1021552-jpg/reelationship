import Link from "next/link";
import { CinematicProfile } from "./cinematic-profile";
import { LandingHero } from "./landing-interactions";
import { Reveal } from "./scroll-motion";

export default function Home() {
  return (
    <main id="main" className="flex-1" tabIndex={-1}>
      <LandingHero>
        <div className="hero-copy">
          <h1 id="hero-title">Four films.<br /><em>One first date.</em></h1>
          <p>A dating app for people who lead with their favorite movies. Pick four films that feel like you, then see what you have in common.</p>
          <div className="hero-actions">
            <Link href="/onboarding" className="button button-primary">Build your profile <span aria-hidden="true">→</span></Link>
            <Link href="/preview" className="hero-secondary">See a sample profile</Link>
          </div>
        </div>
        <CinematicProfile feature />
      </LandingHero>

      <section className="shell section how-section" id="how-it-works" aria-labelledby="how-title">
        <Reveal as="h2" id="how-title">How it works</Reveal>
        <Reveal as="ol" className="steps" stagger>
          <li><h3>Pick your four</h3><p>Search for your favorites or bring them over from Letterboxd.</p></li>
          <li><h3>Make it personal</h3><p>Add a favorite director, character, or movie opinion you’ll defend.</p></li>
          <li><h3>Find the overlap</h3><p>See the films and genres you share and get a place to start a conversation.</p></li>
        </Reveal>
      </section>

      <section className="compatibility" id="compatibility" aria-labelledby="compatibility-title">
        <div className="shell section split">
          <Reveal as="div" className="section-copy" stagger>
            <h2 id="compatibility-title">Start with <em>a shared scene.</em></h2>
            <p>With cinematic compatibility, a shared favorite tells you where your tastes overlap and gives you a place to start a conversation.</p>
            <Link href="/compatibility" className="button button-outline">Try the film taste comparison</Link>
          </Reveal>
          <Reveal as="article" className="match-card" aria-label="Example match between Maya and Jordan">
            <p>Sample match</p>
            <h3>Maya and Jordan</h3>
            <p>Both picked <cite>His Girl Friday</cite>.</p>
            <blockquote>“What’s a movie you’d watch again just for the dialogue?”</blockquote>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
