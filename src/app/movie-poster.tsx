"use client";

import Image from "next/image";
import { useState } from "react";
import type { Movie } from "./onboarding/types";

const archivePosters: Partial<Record<number, string>> = {
  3085: "/posters/friday.jpg",
  961: "/posters/general.jpg",
  10331: "/posters/night.jpg",
  10098: "/posters/kid.jpg",
};

export function MoviePoster({ movie, eager = false }: { movie: Movie; eager?: boolean }) {
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const artwork = movie.artwork;
  const tmdb = typeof movie.poster === "string" && /^\/[\w-]+\.(jpe?g|png|webp)$/i.test(movie.poster)
    ? `https://image.tmdb.org/t/p/w342${movie.poster}` : undefined;
  const commons = artwork && typeof artwork.src === "string" &&
    /^https:\/\/(?:thumb|upload)\.wikimedia\.org\/wikipedia\/commons\//.test(artwork.src) &&
    typeof artwork.source === "string" && artwork.source.startsWith("https://commons.wikimedia.org/wiki/File:");
  const src = [tmdb, archivePosters[movie.id], commons ? artwork.src : undefined]
    .find((source) => source && !failedSources.includes(source));
  const logo = commons && src === artwork.src && artwork.kind === "logo";
  return (
    <div className="movie-artwork">
      <div className={`onboarding-poster${logo ? " onboarding-poster-logo" : ""}`} aria-hidden="true">
        {src ? (
          <Image
            src={src}
            width={342}
            height={513}
            alt=""
            draggable={false}
            loading={eager ? "eager" : "lazy"}
            unoptimized
            onError={() => setFailedSources((previous) => [...previous, src])}
          />
        ) : <span>{movie.title}</span>}
      </div>
      {commons && src === artwork.src && (
        <a className="movie-artwork-credit" href={artwork.source} title={artwork.credit} target="_blank" rel="noreferrer">{artwork.credit}</a>
      )}
    </div>
  );
}
