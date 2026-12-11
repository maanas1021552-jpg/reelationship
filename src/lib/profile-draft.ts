import type { Character, Choice, Movie, Profile } from "../app/onboarding/types";

const storageKey = "reelationship:cinematic-draft:v1";

export function readDraftText(): string | null {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

export function subscribeToDraft(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.storageArea === localStorage && (event.key === storageKey || event.key === null)) onChange();
  }
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

export function parseDraft(text: string | null): Profile | null {
  if (!text) return null;
  try {
    const draft: Profile | null = JSON.parse(text);
    if (
      Array.isArray(draft?.movies) && draft.movies.length === 4 &&
      draft.movies.every((movie: Movie | null) => movie && Number.isSafeInteger(movie.id) && typeof movie.title === "string") &&
      new Set(draft.movies.map(({ id }) => id)).size === 4 &&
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

export function saveDraft(profile: Profile) {
  const movies = profile.movies.map((movie) => ({ ...movie, artwork: movie.artwork ?? undefined }));
  localStorage.setItem(storageKey, JSON.stringify({ ...profile, movies }));
}
