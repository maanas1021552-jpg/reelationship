"use client";

import { useState, type ReactNode } from "react";
import { sharedGenreScenes } from "../../lib/compatibility/genre-scenes";
import { SceneArt } from "./scene-art";
import { filmTitles } from "./featured-scene-art";

export function GenreReel({ genres, children }: { genres: readonly string[]; children: ReactNode }) {
  const scenes = sharedGenreScenes(genres);
  const [turn, setTurn] = useState(0);
  const featured = scenes.findIndex(({ id }) => filmTitles[id]);
  const scene = scenes[(Math.max(0, featured) + turn) % scenes.length];
  if (!scene) return children;

  return (
    <div className="genre-reel">
      <div className="genre-reel-backdrop"><SceneArt key={turn} id={scene.id} /></div>
      <div className="genre-reel-heading">{children}</div>
      <div className="genre-reel-caption">
        <div aria-live="polite">
          <p>{filmTitles[scene.id] ?? scene.genre}</p>
          <p>{scene.title}</p>
        </div>
        {scenes.length > 1 && (
          <button type="button" className="button button-outline" onClick={() => setTurn((current) => current + 1)}>
            Next scene
          </button>
        )}
      </div>
    </div>
  );
}
