import Link from "next/link";
import { CinematicProfile } from "./cinematic-profile";
import { LandingMotion } from "./scroll-motion";
import styles from "./site.module.css";

export default function Home() {
  return (
    <LandingMotion>
      <section className={`shell ${styles.hero}`} aria-labelledby="hero-title">
        <div className={styles.heroCopy}>
          <h1 id="hero-title">Four films.<br />One first date.</h1>
          <p>Lead with the movies you love. Pick four favorites and build a reelationship profile around your taste in film.</p>
          <div className={styles.actions}>
            <Link href="/onboarding" className="button button-primary">Build your profile</Link>
            <a href="#how-it-works" className={styles.textLink}>See how it works</a>
          </div>
        </div>
        <CinematicProfile eager />
      </section>

      <section className={`shell ${styles.how}`} id="how-it-works" aria-labelledby="how-title" tabIndex={-1}>
        <h2 id="how-title" data-reveal>How it works</h2>
        <ol className={styles.steps} data-reveal-steps>
          <li><h3>Pick your four</h3><p>Search for your favorite films or bring your top four over from Letterboxd.</p></li>
          <li><h3>Make it personal</h3><p>Add a favorite director, character, or film opinion you’ll happily defend.</p></li>
          <li><h3>Save your profile</h3><p>Keep a draft on this device or sign in to save your profile privately to your account.</p></li>
        </ol>
      </section>

      <section className={`shell ${styles.matchSection}`} id="compatibility" aria-labelledby="compatibility-title" tabIndex={-1}>
        <div className={styles.match} data-reveal>
          <h2 id="compatibility-title">Start with a shared scene.</h2>
          <p>In this example, <strong>Maya and Jordan both picked <cite>His Girl Friday</cite>.</strong></p>
          <blockquote>A first question for them: “What’s a movie you’d watch again just for the dialogue?”</blockquote>
          <div className={styles.actions}>
            <Link href="/compatibility" className="button button-primary">Compare film tastes</Link>
          </div>
        </div>
      </section>
    </LandingMotion>
  );
}
