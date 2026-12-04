import Link from "next/link";
import { CinematicProfile } from "./cinematic-profile";
import { LandingInteractions } from "./landing-interactions";
import "./landing-concepts.css";

export default function Home() {
  return (
    <LandingInteractions>
      <section className="hero" aria-labelledby="hero-title">
        <div className="shell hero-inner">
          <div className="hero-art" aria-hidden="true">
            <div className="film-strip"><span /><span /><span /></div>
            <div className="hero-poster-wall">
              <div className="poster poster-train" />
              <div className="poster poster-city" />
              <div className="poster poster-noodles" />
              <div className="poster poster-dusk" />
            </div>
            <div className="hero-projection"><div /></div>
          </div>
          <div className="hero-content">
            <p className="eyebrow">The dating app for film lovers</p>
            <h1 id="hero-title">Find your <em>cinematic soulmate.</em></h1>
            <p className="hero-description">Lead with your four favorite films. Meet people who share your taste and break the ice with a movie you both love.</p>
            <div className="hero-actions">
              <Link href="/onboarding" className="button button-primary">Build your cinematic profile</Link>
              <a href="#how-it-works" className="text-link">See how it works</a>
            </div>
          </div>
        </div>
      </section>

      <section className="shell section split" id="how-it-works" aria-labelledby="how-title">
        <div className="section-copy" data-reveal>
          <p className="eyebrow">How it works</p>
          <h2 id="how-title">Your life in <em>four films.</em></h2>
          <ol className="steps">
            <li data-credit><h3>Pick your top four.</h3><p>Start with the films you’d happily watch again on a first date.</p></li>
            <li data-credit><h3>Show what draws you in.</h3><p>Add favorite genres, characters, directors, and a movie take you’ll defend.</p></li>
            <li data-credit><h3>Find common ground.</h3><p>Discover someone whose movie taste gives you a reason to start talking.</p></li>
          </ol>
        </div>
        <div className="landing-card" data-reveal><CinematicProfile /></div>
      </section>

      <section className="compatibility" id="compatibility" aria-labelledby="compatibility-title">
        <div className="shell section split">
          <div className="section-copy" data-reveal>
            <p className="eyebrow">Cinematic compatibility</p>
            <h2 id="compatibility-title">Start with <em>a shared scene.</em></h2>
            <p>reelationship is designed to explain where your movie tastes overlap. A shared favorite, genre, or character can give you something specific to talk about.</p>
            <Link className="button button-primary" href="/onboarding">Build your cinematic profile</Link>
          </div>
          <article className="match-card" data-reveal aria-label="Example match between Maya and Jordan">
            <p className="eyebrow">Example match</p>
            <h3>Maya <span aria-hidden="true">♥</span> Jordan</h3>
            <dl>
              <div><dt>Shared favorite</dt><dd>The Last Train</dd></div>
              <div><dt>Shared genres</dt><dd>Romance and indie drama</dd></div>
            </dl>
            <p className="match-prompt">“What’s a movie ending you still think about?”</p>
          </article>
        </div>
      </section>
    </LandingInteractions>
  );
}
