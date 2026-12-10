import assert from "node:assert/strict";
import test from "node:test";
import { letterboxdUsername, matchFavorite, parsePastedFavorites, readFavorites } from "../src/lib/letterboxd-import.ts";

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
    if (url.pathname === "/3/movie/501") return Response.json({ id: 501, title: "Canonical Name", release_date: "1999-01-01", poster_path: "/poster.jpg" });
    if (url.pathname === "/3/movie/502") return new Response(null, { status: 404 });
    const query = url.searchParams.get("query");
    const year = url.searchParams.get("year");
    return Response.json({ results: [{ id: Number(year), title: query, release_date: year + "-01-01", poster_path: null }] });
  });
  const response = await GET(new Request("http://localhost/api/letterboxd?profile=example"));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.selections.map(({ title, movie }) => [title, movie?.id]), [["Older Film", 1960], ["Newer Film", 2020], ["Localized Name", 501], ["Removed Film", undefined]]);
  assert.equal(body.selections[2].movie.title, "Canonical Name");
  assert.ok(!JSON.stringify(body).includes("app-token"));
});
