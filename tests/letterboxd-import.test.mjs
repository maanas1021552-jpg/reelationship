import assert from "node:assert/strict";
import test from "node:test";
import { letterboxdUsername, matchFavorite, readFavorites } from "../src/lib/letterboxd-import.ts";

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
      ] });
    }
    if (url.pathname.endsWith("/production/two")) {
      return Response.json({ name: "Newer Film", releaseYear: 2020 });
    }
    assert.equal(url.hostname, "api.themoviedb.org");
    const query = url.searchParams.get("query");
    const year = url.searchParams.get("year");
    return Response.json({ results: [{ id: Number(year), title: query, release_date: year + "-01-01", poster_path: null }] });
  });
  const response = await GET(new Request("http://localhost/api/letterboxd?profile=example"));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.selections.map(({ title, movie }) => [title, movie.id]), [["Older Film", 1960], ["Newer Film", 2020]]);
  assert.ok(!JSON.stringify(body).includes("app-token"));
});
