import assert from "node:assert/strict";
import test from "node:test";
import { zipSync, strToU8 } from "fflate";
import { letterboxdUsername, matchFavorite, parsePastedFavorites, readFavorites } from "../src/lib/letterboxd-import.ts";
import { readLetterboxdExport } from "../src/lib/letterboxd-export.ts";
import { inferTaste, sampleRatings } from "../src/lib/ratings-taste.ts";

test("Letterboxd ZIP uses the pinned order and shares only film identifiers", () => {
  const archive = zipSync({
    "profile.csv": strToU8('Username,Email Address,Bio,Favorite Films\r\nsample,private@example.com,"two\r\nlines","https://boxd.it/Bb2, https://boxd.it/Aa1, https://letterboxd.com/film/the-matrix/, https://boxd.it/Cc3"'),
    "watched.csv": strToU8('Date,Name,Year,Letterboxd URI\r\n2022-01-01,Dune,2021,https://boxd.it/Aa1\r\n2022-01-02,"Paris, Texas",1984,https://boxd.it/Bb2/'),
    "deleted/profile.csv": strToU8("Favorite Films\nhttps://boxd.it/delete"),
  });
  assert.deepEqual(readLetterboxdExport(archive).favorites, [
    { title: "Paris, Texas", year: "1984" },
    { title: "Dune", year: "2021" },
    { slug: "the-matrix" },
    null,
  ]);
  assert.throws(() => readLetterboxdExport(new Uint8Array()), /Could not open this ZIP/);
});

test("ratings can be analyzed with no pinned favorites and use the latest valid half-star rating", () => {
  const archive = zipSync({
    "profile.csv": strToU8("Username,Email Address,Favorite Films\nexample,private@example.com,"),
    "ratings.csv": strToU8("Date,Name,Year,Rating,Letterboxd URI\n2022-01-01,Dune,2021,4,https://boxd.it/a\n2023-01-01,Dune,2021,4.5,https://boxd.it/a\n2023-01-01,Alien,1979,4.1,https://boxd.it/b\n2023-01-01,The Matrix,1999,,https://boxd.it/c"),
  });
  assert.deepEqual(readLetterboxdExport(archive), {
    favorites: [],
    ratings: [{ title: "Dune", year: "2021", rating: 4.5, date: "2023-01-01" }],
  });
});

test("taste analysis favors repeated leads and uses lower ratings as comparison evidence", () => {
  const scienceFiction = { id: 878, name: "Science Fiction" };
  const action = { id: 28, name: "Action" };
  const lead = { id: 117642, name: "Rebecca Ferguson" };
  const cameo = { id: 2110417, name: "Supporting actor" };
  const profile = inferTaste([
    { id: 438631, title: "Dune", year: "2021", date: "2023-01-01", rating: 5, genres: [scienceFiction, action], actors: [lead, cameo] },
    { id: 693134, title: "Dune: Part Two", year: "2024", date: "2024-01-01", rating: 5, genres: [scienceFiction], actors: [lead] },
    { id: 105, title: "Comparison film", year: "1985", date: "2025-01-01", rating: 1, genres: [action], actors: [cameo] },
  ]);
  assert.equal(profile.matched, 3);
  assert.deepEqual(profile.genres.map(({ id }) => id), [scienceFiction.id]);
  assert.deepEqual(profile.actors.map(({ id }) => id), [lead.id]);
  assert.deepEqual(profile.actors[0].examples, ["Dune", "Dune: Part Two"]);
  const ratings = Array.from({ length: 40 }, (_, index) =>
    ({ title: `Film ${index}`, year: "2024", date: "2024-01-01", rating: index < 20 ? 5 : 3 }));
  assert.equal(sampleRatings(ratings).length, 18);
  assert.equal(sampleRatings(ratings).filter(({ rating }) => rating >= 4).length, 12);
});

test("raising the favorite cutoff reranks the same sample without changing its size", () => {
  const adventure = { id: 12, name: "Adventure" };
  const horror = { id: 27, name: "Horror" };
  const films = [
    { id: 1, title: "Favorite", year: "2024", date: "", rating: 5, genres: [adventure], actors: [] },
    { id: 2, title: "Liked", year: "2023", date: "", rating: 4, genres: [adventure, horror], actors: [] },
  ];
  assert.deepEqual(inferTaste(films, 4).genres.map(({ name }) => name), ["Adventure", "Horror"]);
  const strict = inferTaste(films, 5);
  assert.equal(strict.matched, 2);
  assert.equal(strict.favorites, 1);
  assert.deepEqual(strict.genres.map(({ name }) => name), ["Adventure"]);
});

test("pasted favorites preserve order and require a year for each film", () => {
  assert.deepEqual(parsePastedFavorites("  Dune (2021)\r\n\r\nAlien (1979) "), [
    { title: "Dune", year: "2021" },
    { title: "Alien", year: "1979" },
  ]);
  assert.equal(parsePastedFavorites("Dune (2021)\nAlien"), null);
  assert.equal(parsePastedFavorites("Dune (2021)\n".repeat(5)), null);
});

test("profile import accepts only Letterboxd usernames and supported public profile URLs", () => {
  assert.equal(letterboxdUsername("@Example_Name"), "example_name");
  assert.equal(letterboxdUsername("https://letterboxd.com/Example_Name/"), "example_name");
  assert.equal(letterboxdUsername("https://letterboxd.com.evil.example/example"), null);
  assert.equal(letterboxdUsername("https://letterboxd.com/example/films/"), null);
  assert.equal(letterboxdUsername("https://someone@letterboxd.com/example/"), null);
});

test("favorites retain their Letterboxd order and permit ID-only summaries", () => {
  const favoriteFilmProductions = [
    { production: { id: "bitt", name: "The Thing", releaseYear: 1982 } },
    { production: { id: "AB" } },
    { production: { id: "../bad" } },
  ];
  assert.deepEqual(readFavorites({ favoriteFilmProductions }), [
    { lid: "bitt", title: "The Thing", year: "1982" },
    { lid: "AB", title: "", year: "" },
  ]);
  assert.deepEqual(readFavorites(null), []);
});

test("ambiguous titles and remakes cannot get the wrong TMDB ID", () => {
  const original = { id: 1091, title: "The Thing", year: "1982", poster: null };
  const remake = { ...original, id: 60935, year: "2011" };
  assert.equal(matchFavorite({ title: "the thing", year: "1982" }, [remake, original]), original);
  assert.equal(matchFavorite({ title: "the thing", year: "" }, [original]), null);
  assert.equal(matchFavorite({ title: "the thing", year: "1982" }, [original, { ...original, id: 12 }]), null);
});

test("the import route uses public profile metadata, app authorization, and ordered TMDB matches", async (t) => {
  const { GET } = await import("../src/app/api/letterboxd/route.ts");
  const keys = { LETTERBOXD_CLIENT_ID: "test-client", LETTERBOXD_CLIENT_SECRET: "test-secret", TMDB_READ_ACCESS_TOKEN: "test-tmdb" };
  const previous = Object.fromEntries(Object.keys(keys).map(key => [key, process.env[key]]));
  Object.assign(process.env, keys);
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  t.mock.method(globalThis, "fetch", async (input, options) => {
    const url = new URL(input);
    if (url.hostname === "letterboxd.com") {
      assert.equal(options.method, "HEAD");
      assert.equal(options.redirect, "manual");
      return new Response(null, { headers: { "x-letterboxd-identifier": "abcd" } });
    }
    if (url.pathname.endsWith("/auth/token")) {
      assert.equal(options.body.get("grant_type"), "client_credentials");
      return Response.json({ access_token: "app-token" });
    }
    if (url.pathname.endsWith("/member/abcd")) {
      assert.equal(options.headers.Authorization, "Bearer app-token");
      return Response.json({ favoriteFilmProductions: [
        { production: { id: "one", name: "Older Film", releaseYear: 1960 } },
        { production: { id: "two" } },
        { production: { id: "three", name: "Localized Name", links: [{ type: "tmdb", id: "501", url: "https://unused.example/film" }] } },
        { production: { id: "four", name: "Removed Film", links: [{ type: "tmdb", id: "502" }] } },
      ] });
    }
    if (url.pathname.endsWith("/production/two")) {
      return Response.json({ name: "Newer Film", releaseYear: 2020 });
    }
    assert.equal(url.hostname, "api.themoviedb.org");
    if (url.pathname === "/3/movie/501") return Response.json({ id: 501, title: "Canonical Name", release_date: "1999-01-01", poster_path: "/poster.jpg", original_language: "hi" });
    if (url.pathname === "/3/movie/502") return new Response(null, { status: 404 });
    const query = url.searchParams.get("query");
    const year = url.searchParams.get("year");
    return Response.json({ results: [{ id: Number(year), title: query, release_date: year + "-01-01", poster_path: null, original_language: "en" }] });
  });
  const response = await GET(new Request("http://localhost/api/letterboxd?profile=example"));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.selections.map(({ title, movie }) => [title, movie?.id]), [["Older Film", 1960], ["Newer Film", 2020], ["Localized Name", 501], ["Removed Film", undefined]]);
  assert.equal(body.selections[2].movie.title, "Canonical Name");
  assert.equal(body.selections[2].movie.originalHindi, true);
  assert.equal(body.selections[0].movie.originalHindi, false);
  assert.ok(!JSON.stringify(body).includes("app-token"));
});
