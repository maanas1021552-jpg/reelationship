import type { Metadata } from "next";
import Image from "next/image";
import { Onboarding } from "./onboarding";
import { usesTmdb } from "@/lib/movie-catalog";

export const metadata: Metadata = { title: "Build Your Cinematic Profile" };

export default function OnboardingPage() {
  const tmdbEnabled = usesTmdb();
  return (
    <main id="main" className="shell section onboarding flex-1" tabIndex={-1}>
      <h1>Your cinematic <em>profile.</em></h1>
      <Onboarding
        letterboxdEnabled={Boolean(process.env.LETTERBOXD_CLIENT_ID?.trim() && process.env.LETTERBOXD_CLIENT_SECRET?.trim())}
        tmdbEnabled={tmdbEnabled}
      />
      <footer className="movie-credits">
        <h2>Movie data credits</h2>
        {tmdbEnabled ? (
          <>
            <a href="https://www.themoviedb.org">
              <Image src="/tmdb-logo.svg" alt="The Movie Database" width={62} height={45} unoptimized />
            </a>
            <p>Movie data and posters from <a href="https://www.themoviedb.org">The Movie Database</a>.</p>
            <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
          </>
        ) : (
          <p>Movie metadata from <a href="https://www.wikidata.org/">Wikidata</a>. Available artwork from <a href="https://commons.wikimedia.org/">Wikimedia Commons</a>.</p>
        )}
      </footer>
    </main>
  );
}
