import { letterboxdUsername, linkedTmdbId, matchFavorite, readFavorites } from "../../../lib/letterboxd-import.ts";
import { MovieApiError } from "../../../lib/tmdb.ts";
import { catalogMovieById, searchCatalog } from "../../../lib/movie-catalog.ts";

const api = "https://api.letterboxd.com/api/v0";
const errorResponse = (error: string, status: number, headers?: HeadersInit) => Response.json({ error }, { status, headers });

export async function GET(request: Request) {
  const username = letterboxdUsername(new URL(request.url).searchParams.get("profile") ?? "");
  if (!username) return errorResponse("Enter a Letterboxd username or a full public profile URL.", 400);

  const clientId = process.env.LETTERBOXD_CLIENT_ID?.trim();
  const clientSecret = process.env.LETTERBOXD_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return errorResponse("Letterboxd import needs an approved API connection.", 503);

  // Each request uses a fixed host, and profile redirects are never followed.
  const signal = AbortSignal.timeout(12000);

  try {
    const profile = await fetch(`https://letterboxd.com/${username}/`, { method: "HEAD", redirect: "manual", signal });
    const lid = profile.headers.get("x-letterboxd-identifier");
    if (profile.status === 429) return errorResponse("Letterboxd is busy. Try again shortly.", 429, { "Retry-After": profile.headers.get("Retry-After") ?? "30" });
    if (!profile.ok || !lid || !/^[a-z0-9]+$/i.test(lid)) {
      return errorResponse("Could not find that public profile. Check the Letterboxd username.", 404);
    }

    const credentials = await fetch(`${api}/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({ grant_type: "client_credentials", client_id: clientId, client_secret: clientSecret }),
      signal,
    });
    if (!credentials.ok) return errorResponse("Letterboxd could not authorize the import. Try again later.", 502);
    const token = (await credentials.json()).access_token;
    if (typeof token !== "string" || !token) return errorResponse("Letterboxd did not return an import token.", 502);

    const member = await fetch(`${api}/member/${lid}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      signal,
    });
    if (member.status === 429) return errorResponse("Letterboxd is busy. Try again shortly.", 429, { "Retry-After": member.headers.get("Retry-After") ?? "30" });
    if (member.status === 404) return errorResponse("This profile is unavailable through the Letterboxd API.", 404);
    if (!member.ok) return errorResponse("Letterboxd could not load those favorites. Try again later.", 502);

    const favorites = readFavorites(await member.json());
    if (!favorites.length) return errorResponse("This profile has no film favorites available to import.", 404);
    const selections = await Promise.all(favorites.map(async ({ lid, title, year, tmdbId }) => {
      if (!tmdbId && (!title || !year)) {
        const details = await fetch(`${api}/production/${lid}`, {
          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
          signal,
        });
        if (details.ok) {
          const film = await details.json();
          if (typeof film.name === "string" && film.name.trim()) title = film.name.trim();
          if (Number.isInteger(film.releaseYear)) year = String(film.releaseYear);
          tmdbId = linkedTmdbId(film.links);
        }
      }
      const movie = tmdbId ? await catalogMovieById(tmdbId)
        : title && year ? matchFavorite({ title, year }, await searchCatalog(title, year)) : null;
      return { title: title || movie?.title || "Unavailable favorite", year: year || movie?.year || "", movie };
    }));
    return Response.json({ selections });
  } catch (error) {
    if (error instanceof MovieApiError) {
      return errorResponse(error.message, error.status, error.retryAfter ? { "Retry-After": error.retryAfter } : undefined);
    }
    return errorResponse("Could not load those favorites. Please try again.", 502);
  }
}
