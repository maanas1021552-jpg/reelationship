const [profile, ...extraArgs] = process.argv.slice(2);
if (extraArgs.length) {
  console.error("Usage: npm run check:movie-apis -- [letterboxd-profile]");
  process.exit(1);
}

const origin = "http://127.0.0.1:3000";

async function check(label, path, inspect) {
  let response;
  try {
    response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(20000) });
  } catch {
    console.error(`FAIL ${label} — Could not reach ${origin} or the request timed out.`);
    process.exitCode = 1;
    return;
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    console.error(`FAIL ${label} — HTTP ${response.status}. ${body?.error ?? "No API error message."}`);
    process.exitCode = 1;
    return;
  }

  const result = inspect(body);
  if (!result) {
    console.error(`FAIL ${label} — No usable results returned.`);
    process.exitCode = 1;
    return;
  }
  console.log(`OK ${label} — ${result}`);
}

await check("Movie search", "/api/movies?q=Dune", (body) =>
  body?.movies?.some((movie) => Number.isSafeInteger(movie.id) && movie.title && movie.year) &&
  `${body.movies.length} results with film metadata`);
await check("Movie genres", "/api/movies?mode=genres", (body) =>
  body?.genres?.length && `${body.genres.length} genres`);
await check("Movie credits", "/api/movies?mode=credits&id=11", (body) =>
  Array.isArray(body?.characters) && Array.isArray(body?.directors) &&
  `${body.characters.length} characters, ${body.directors.length} directors`);

const titles = "Dune (2021)\nInterstellar (2014)\nAlien (1979)\nThe Matrix (1999)";
const favorites = new URLSearchParams({ mode: "favorites", titles });
const expectedIds = [438631, 157336, 348, 603];
await check("Pasted favorites", `/api/movies?${favorites}`, (body) =>
  body?.selections?.length === expectedIds.length &&
  expectedIds.every((id, index) => body.selections[index].movie?.id === id) &&
  "Four films matched in order");

if (profile) {
  const query = new URLSearchParams({ profile });
  await check("Letterboxd favorites", `/api/letterboxd?${query}`, (body) => {
    const selections = body?.selections;
    const matched = selections?.filter(({ movie }) => Number.isSafeInteger(movie?.id)).length;
    return matched && `${matched} of ${selections.length} favorites matched to film records`;
  });
} else {
  console.log("SKIP Authorized Letterboxd import — Provide a profile if you have Letterboxd API access.");
}
