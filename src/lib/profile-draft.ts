import type { Character, Choice, Movie, Profile } from "../app/onboarding/types";

const storageKey = "reelationship:cinematic-draft:v1";

type BrowserDraft = Profile & { step?: number };

export function readDraftText(): string | null {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

export function parseDraft(text: string | null): BrowserDraft | null {
  if (!text) return null;
  try {
    const draft: BrowserDraft | null = JSON.parse(text);
    if (
      Array.isArray(draft?.movies) && draft.movies.length <= 4 &&
      draft.movies.every((movie: Movie | null) => movie && Number.isSafeInteger(movie.id) && typeof movie.title === "string") &&
      new Set(draft.movies.map(({ id }) => id)).size === draft.movies.length &&
      Array.isArray(draft.genres) && draft.genres.every(validChoice) &&
      Array.isArray(draft.directors) && draft.directors.every(validChoice) &&
      Array.isArray(draft.characters) && draft.characters.every(validCharacter) &&
      typeof draft.hotTake === "string" && typeof draft.movieNight === "string"
    ) return draft;
  } catch {
    // Older or invalid browser data may be unreadable.
  }
  return null;
}

function validChoice(choice: Choice | null) {
  return choice && Number.isSafeInteger(choice.id) && typeof choice.name === "string";
}

function validCharacter(character: Character | null) {
  return character && typeof character.id === "string" && typeof character.name === "string";
}

export function saveDraft(profile: Profile, step?: number) {
  const movies = profile.movies.map((movie) => ({ ...movie, artwork: movie.artwork ?? undefined }));
  localStorage.setItem(storageKey, JSON.stringify({ ...profile, movies, step }));
}
