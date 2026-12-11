import { unzipSync } from "fflate";
import Papa from "papaparse";

type Film = { title: string; year: string } | { slug: string } | null;

function filmReference(value: string) {
  const short = /^https?:\/\/boxd\.it\/([a-z0-9]+)\/?$/i.exec(value);
  if (short) return { key: short[1] };
  const full = /^https?:\/\/(?:www\.)?letterboxd\.com\/film\/([a-z0-9_-]{1,150})\/?$/i.exec(value);
  return full ? { key: `film/${full[1].toLowerCase()}`, slug: full[1].toLowerCase() } : null;
}

export function readLetterboxdExport(bytes: Uint8Array): Film[] {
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
  if (!favorites.length) throw new Error("This export has no pinned favorites.");

  const references = favorites.map(filmReference);
  const wanted = new Set(references.flatMap((reference) => reference ? [reference.key] : []));
  const titles = new Map<string, { title: string; year: string }>();
  for (const name of ["watched.csv", "diary.csv", "ratings.csv", "watchlist.csv"]) {
    for (const row of rows(name)) {
      const reference = filmReference(row["Letterboxd URI"]?.trim() ?? "");
      const title = row.Name?.trim();
      const year = row.Year?.trim();
      if (reference && wanted.has(reference.key) && title && title.length <= 100 && /^\d{4}$/.test(year ?? "")) {
        titles.set(reference.key, { title, year });
      }
    }
    if (titles.size === wanted.size) break;
  }
  return references.map((reference) => reference
    ? titles.get(reference.key) ?? (reference.slug ? { slug: reference.slug } : null)
    : null);
}
