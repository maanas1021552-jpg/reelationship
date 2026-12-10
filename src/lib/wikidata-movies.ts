import type { Credits, Movie } from "../app/onboarding/types";
import { MovieApiError } from "./tmdb.ts";

type Snak = { datavalue?: { value: unknown } };
type Claim = { rank?: string; mainsnak?: Snak; qualifiers?: Record<string, Snak[]> };
type Entity = {
  id: string;
  labels?: Record<string, { value: string }>;
  claims?: Record<string, Claim[]>;
};

const agent = "reelationship/1.0 (https://github.com/maanas1021552-jpg/reelationship)";
const qid = /^Q[1-9]\d*$/;
const movieGenres = [
  [28, "Action"], [12, "Adventure"], [16, "Animation"], [35, "Comedy"], [80, "Crime"],
  [99, "Documentary"], [18, "Drama"], [10751, "Family"], [14, "Fantasy"], [36, "History"],
  [27, "Horror"], [10402, "Music"], [9648, "Mystery"], [10749, "Romance"],
  [878, "Science Fiction"], [10770, "TV Movie"], [53, "Thriller"], [10752, "War"], [37, "Western"],
] as const;

export const catalogGenres = movieGenres.map(([id, name]) => ({ id, name }));

async function wikidata<T>(parameters: Record<string, string>, revalidate = 86400): Promise<T> {
  const query = new URLSearchParams({ ...parameters, format: "json" });
  const response = await fetch(`https://www.wikidata.org/w/api.php?${query}`, {
    headers: { Accept: "application/json", "User-Agent": agent },
    next: { revalidate },
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 429) {
    throw new MovieApiError(429, "Wikidata is receiving too many requests. Try again shortly.", response.headers.get("Retry-After") ?? "30");
  }
  if (!response.ok) throw new MovieApiError(502, "The movie catalog could not load these results.");
  const payload = await response.json();
  if (payload.error) throw new MovieApiError(502, "The movie catalog could not load these results.");
  return payload;
}

async function itemIds(search: string, limit: number) {
  const data = await wikidata<{ query?: { search?: { title: string }[] } }>({
    action: "query", list: "search", srsearch: search, srlimit: String(limit), srprop: "",
  }, 3600);
  return (data.query?.search ?? []).map(({ title }) => title).filter((id) => qid.test(id));
}

async function entities(ids: string[]): Promise<Record<string, Entity>> {
  if (!ids.length) return {};
  return (await wikidata<{ entities: Record<string, Entity> }>({
    action: "wbgetentities", ids: ids.join("|"), props: "labels|claims", languages: "en|mul|en-gb|en-us",
  })).entities;
}

function claims(entity: Entity, property: string) {
  const entries = (entity.claims?.[property] ?? []).filter(({ rank }) => rank !== "deprecated");
  const preferred = entries.filter(({ rank }) => rank === "preferred");
  return preferred.length ? preferred : entries;
}

function claimValues(entity: Entity, property: string): unknown[] {
  return claims(entity, property).map(({ mainsnak }) => mainsnak?.datavalue?.value);
}

function externalId(value: unknown): number | null {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

function entityId(value: unknown): string | null {
  return value && typeof value === "object" && "id" in value && typeof value.id === "string" && qid.test(value.id)
    ? value.id : null;
}

function firstReleaseYear(entity: Entity): string {
  const years = claimValues(entity, "P577").flatMap((value) => {
    if (!value || typeof value !== "object" || !("time" in value) || typeof value.time !== "string" ||
      !("precision" in value) || typeof value.precision !== "number" || value.precision < 9) return [];
    const year = /^\+(\d{4})-/.exec(value.time)?.[1];
    return year ? [year] : [];
  });
  return years.sort()[0] ?? "";
}

function label(entity: Entity | undefined) {
  const labels = entity?.labels;
  return labels?.en?.value ?? labels?.mul?.value ?? labels?.["en-gb"]?.value ?? labels?.["en-us"]?.value;
}

function asMovie(entity: Entity | undefined): Movie | null {
  const title = label(entity);
  if (!entity || !title) return null;
  if (["P31", "P136"].some((property) =>
    claimValues(entity, property).some((value) => entityId(value) === "Q185529"),
  )) return null;
  const ids = new Set(claimValues(entity, "P4947").map(externalId).filter((id): id is number => id !== null));
  if (ids.size !== 1) return null;
  const id = [...ids][0];
  return { id, title, year: firstReleaseYear(entity), poster: null };
}

export async function searchWikidataMovies(query: string, year?: string): Promise<Movie[]> {
  const words = query.normalize("NFKC").replace(/[^\p{L}\p{N}\p{M}\s]+/gu, " ").trim();
  if (!words) return [];
  const ids = await itemIds(`"${words}" haswbstatement:P4947`, 24);
  const records = await entities(ids);
  const movies = new Map<number, Movie>();
  for (const id of ids) {
    const movie = asMovie(records[id]);
    if (movie && (!year || movie.year === year)) movies.set(movie.id, movie);
  }
  return [...movies.values()];
}

async function findWikidataFilm(id: number) {
  const ids = await itemIds(`haswbstatement:P4947=${id}`, 5);
  const records = await entities(ids);
  return ids.map((item) => records[item]).find((entity) => asMovie(entity)?.id === id);
}

export async function wikidataMovieById(id: number): Promise<Movie | null> {
  return asMovie(await findWikidataFilm(id));
}

export async function wikidataCredits(id: number): Promise<Credits> {
  const film = await findWikidataFilm(id);
  if (!film) return { directors: [], characters: [] };

  const directorIds = claimValues(film, "P57").map(entityId).filter((value): value is string => value !== null);
  const roles = claims(film, "P161").flatMap(({ qualifiers }) =>
    (qualifiers?.P453 ?? []).map(({ datavalue }) => entityId(datavalue?.value)).filter((value): value is string => value !== null),
  );
  const ids = [...new Set([...directorIds, ...roles])].slice(0, 50);
  const linked = await entities(ids);
  const directors = new Map<number, { id: number; name: string }>();
  const characters = new Map<string, { id: string; name: string }>();
  for (const director of directorIds) {
    const entry = linked[director];
    const name = label(entry);
    const id = entry && claimValues(entry, "P4985").map(externalId).find((value) => value !== null);
    if (id && name) directors.set(id, { id, name });
  }
  for (const role of roles) {
    const name = label(linked[role]);
    if (name) characters.set(role, { id: `wikidata-${role}`, name });
  }
  return { directors: [...directors.values()], characters: [...characters.values()] };
}
