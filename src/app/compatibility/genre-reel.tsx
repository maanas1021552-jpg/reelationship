"use client";

import { useState } from "react";
import { sharedGenreScenes } from "../../lib/compatibility/genre-scenes";
import { SceneArt } from "./scene-art";

export function GenreReel({ genres }: { genres: readonly string[] }) {
  const scenes = sharedGenreScenes(genres);
  const [turn, setTurn] = useState(0);
  const scene = scenes[turn % scenes.length];
  if (!scene) return null;

  return (
    <figure className="genre-reel">
      <SceneArt key={turn} id={scene.id} />
      <figcaption className="genre-reel-caption">
        <div aria-live="polite">
          <p className="muted">{scene.genre}</p>
          <p>{scene.title}</p>
        </div>
        {scenes.length > 1 && (
          <button type="button" className="button button-outline" onClick={() => setTurn((current) => current + 1)}>
            Next scene
          </button>
        )}
      </figcaption>
    </figure>
  );
}
