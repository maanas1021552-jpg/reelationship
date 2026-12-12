import { unzipSync } from "fflate";
import Papa from "papaparse";
import type { FilmReference, RatedFilm } from "./ratings-taste";

type Film = FilmReference | { slug: string } | null;

function rowFilm(row: Record<string, string>): FilmReference | null {
  const title = row.Name?.trim();
  const year = row.Year?.trim();
  if (!title || title.length > 100 || !year || !/^\d{4}$/.test(year)) return null;
  return { title, year };
}

function filmReference(value: string) {
  const short = /^https?:\/\/boxd\.it\/([a-z0-9]+)\/?$/i.exec(value);
  if (short) return { key: short[1] };
  const full = /^https?:\/\/(?:www\.)?letterboxd\.com\/film\/([a-z0-9_-]{1,150})\/?$/i.exec(value);
  return full ? { key: `film/${full[1].toLowerCase()}`, slug: full[1].toLowerCase() } : null;
}

export function readLetterboxdExport(bytes: Uint8Array): { favorites: Film[]; ratings: RatedFilm[] } {
  if (bytes.length > 20_000_000) throw new Error("Choose a Letterboxd ZIP smaller than 20 MB.");
  let files: ReturnType<typeof unzipSync>;
  try {
    files = unzipSync(bytes, { filter: ({ name, originalSize }) =>
      /^(profile|watched|diary|ratings|watchlist)\.csv$/.test(name) && originalSize <= 12_000_000,
    });
  } catch {
    throw new Error("Could not open this ZIP. Download a fresh copy from Letterboxd.");
  }
  const decoder = new TextDecoder();
  function rows(name: string) {
    const file = files[name];
    return file ? Papa.parse<Record<string, string>>(decoder.decode(file), {
      header: true, delimiter: ",", skipEmptyLines: "greedy",
    }).data : [];
  }

  const [profile] = rows("profile.csv");
  if (typeof profile?.["Favorite Films"] !== "string") throw new Error("Choose the original ZIP from Letterboxd’s export page.");
  const favorites = profile["Favorite Films"].split(/[,;\s]+/).filter(Boolean).slice(0, 4);
  const ratingRows = rows("ratings.csv");
  const ratings = new Map<string, RatedFilm>();
  for (const row of ratingRows) {
    const film = rowFilm(row);
    const rating = Number(row.Rating);
    if (!film || rating < 0.5 || rating > 5 || !Number.isInteger(rating * 2)) continue;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(row.Date?.trim() ?? "") ? row.Date.trim() : "";
    const key = JSON.stringify([film.title.normalize("NFKC").toLowerCase(), film.year]);
    const previous = ratings.get(key);
    if (!previous || date > previous.date) ratings.set(key, { ...film, rating, date });
  }

  const references = favorites.map(filmReference);
  const wanted = new Set(references.flatMap((reference) => reference ? [reference.key] : []));
  const titles = new Map<string, FilmReference>();
  for (const name of ["watched.csv", "diary.csv", "ratings.csv", "watchlist.csv"]) {
    if (titles.size === wanted.size) break;
    for (const row of name === "ratings.csv" ? ratingRows : rows(name)) {
      const reference = filmReference(row["Letterboxd URI"]?.trim() ?? "");
      const film = rowFilm(row);
      if (reference && film && wanted.has(reference.key)) titles.set(reference.key, film);
    }
  }
  return {
    favorites: references.map((reference) => reference
      ? titles.get(reference.key) ?? (reference.slug ? { slug: reference.slug } : null)
      : null),
    ratings: [...ratings.values()],
  };
}
