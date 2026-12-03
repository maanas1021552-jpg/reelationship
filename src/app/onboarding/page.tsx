import type { Metadata } from "next";
import Image from "next/image";
import { Onboarding } from "./onboarding";

export const metadata: Metadata = { title: "Build Your Cinematic Profile" };

export default function OnboardingPage() {
  return (
    <main id="main" className="shell section onboarding flex-1" tabIndex={-1}>
      <h1>Your cinematic <em>profile.</em></h1>
      <Onboarding />
      <footer className="movie-credits">
        <h2>Movie data credits</h2>
        <a href="https://www.themoviedb.org">
          <Image src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="The Movie Database" width={82} height={16} unoptimized />
        </a>
        <p>Movie data and posters from <a href="https://www.themoviedb.org">The Movie Database</a>.</p>
        <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      </footer>
    </main>
  );
}
