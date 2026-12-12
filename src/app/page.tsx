import Link from "next/link";
import { CinematicProfile } from "./cinematic-profile";
import { StepReveal } from "./scroll-motion";
import styles from "./site.module.css";

export default function Home() {
  return (
    <main id="main" className="flex-1" tabIndex={-1}>
      <section className={`shell ${styles.hero}`} aria-labelledby="hero-title">
        <div className={styles.heroCopy}>
          <h1 id="hero-title">Four films.<br />One first date.</h1>
          <p>A dating app for people who lead with their favorite movies. Pick the four that feel like you and see who shares your taste.</p>
          <div className={styles.actions}>
            <Link href="/onboarding" className="button button-primary">Build your profile</Link>
            <a href="#how-it-works" className={styles.textLink}>See how it works</a>
          </div>
        </div>
        <CinematicProfile eager />
      </section>

      <section className={`shell ${styles.how}`} id="how-it-works" aria-labelledby="how-title" tabIndex={-1}>
        <h2 id="how-title">How it works</h2>
        <StepReveal className={styles.steps}>
          <li><h3>Pick your four</h3><p>Search for your favorite films or bring your top four over from Letterboxd.</p></li>
          <li><h3>Make it personal</h3><p>Add a favorite director, character, or film opinion you’ll happily defend.</p></li>
          <li><h3>Find the overlap</h3><p>See which films and genres you share, then start a conversation from there.</p></li>
        </StepReveal>
      </section>

      <section className={`shell ${styles.matchSection}`} id="compatibility" aria-labelledby="compatibility-title" tabIndex={-1}>
        <div className={styles.match}>
          <h2 id="compatibility-title">Start with a shared scene.</h2>
          <p><strong>Maya and Jordan both picked <cite>His Girl Friday</cite>.</strong></p>
          <blockquote>A first question for them: “What’s a movie you’d watch again just for the dialogue?”</blockquote>
          <div className={styles.actions}>
            <Link href="/compatibility" className="button button-primary">Compare film tastes</Link>
            <Link href="/discover" className={styles.textLink}>Try discovery demo</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
