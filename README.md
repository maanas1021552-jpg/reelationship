# reelationship

reelationship is a movie-based dating app in development. The goal is to help people connect through their favorite films, genres, characters, and stories.

## Milestone 1

The landing page introduces cinematic profiles and shows an example of how shared movie preferences could start a conversation. The navigation includes a read-only example at `/preview`. The sample people and compatibility example are fictional. This milestone requires no API credentials or database.

The existing stack uses Next.js App Router, React, TypeScript, and Tailwind CSS. The landing page and preview share typography, colors, navigation, and a cinematic profile component. The home and sample profile use archival film posters with sources listed below.

## Run locally

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Follow **How it works** and **Compatibility** to their sections, then choose **Sample profile**. On `/preview`, check that Maya’s four posters appear and **Back to home** returns to the landing page. At a narrow viewport, check that the navigation and cards fit without horizontal scrolling. Use Tab and Enter to test the skip link and navigation.

```sh
npm run lint
npm run build
```

## Milestone 2 · Movie search and onboarding

The landing page opens the profile builder at `/onboarding`. Pick four distinct films using TMDB search, then optionally add genres, characters and directors from your selected films, and movie prompts. Review the profile and explicitly save a draft to return to it in the same browser. The draft stays in browser storage. Letterboxd import is deferred.

### Configure movie search

1. Get an API Read Access Token from your [TMDB API settings](https://www.themoviedb.org/settings/api).
2. In the project root, add this line to the gitignored `.env.local` file and substitute your own token.

   ```dotenv
   TMDB_READ_ACCESS_TOKEN=your_read_access_token
   ```

3. Restart `npm run dev` and open `/onboarding`. Search for **Dune** to confirm title and year distinguish the results. Pick four films, try the optional credits and prompts, then save and reload to check the draft.

The movie Route Handler keeps the bearer token server-side, caches search results for one hour and genres and credits for one day, and relays TMDB rate-limit responses. Review can be used with the browser draft after setup. Movie data and posters are credited to TMDB in the onboarding footer.

## Milestone 3 · Accounts and private profiles

**Testing checkpoint.** The local signup form opened with the Supabase configuration. Live signup, email confirmation, sign-out, and sign-in are deferred. Continue discovery development with fictional profiles and simulated interactions. Resume the live account checks before enabling discovery for real users.

1. Create a Supabase project and enable **Email** authentication with email confirmation. Under **Authentication → URL Configuration**, set the Site URL to the exact app origin you use, such as `http://127.0.0.1:3000`.
2. In the **Confirm signup** email template, replace `{{ .ConfirmationURL }}` in the confirmation link with `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`.
3. Add the project URL and publishable key to the existing gitignored `.env.local`, alongside the TMDB token. Use the project's publishable key.

   ```dotenv
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_PUBLISHABLE_KEY=your_publishable_key
   ```

4. Run [the private profiles migration](supabase/migrations/20261203000000_private_cinematic_profiles.sql) in the Supabase SQL Editor or deploy it through your migration workflow. Restart the dev server.

Open **Account**, create an account, and follow the confirmation email. In onboarding, make a profile or use your existing browser draft and choose **Save private profile** on the review step. Sign out and back in, then choose **Load saved profile** on the first onboarding step. On a second account, verify that it reports no saved profile. The Account page also lets you delete the profile and its saved film selections.

Supabase Auth owns email and account identity. PostgreSQL stores private preferences in `cinematic_profiles` and ordered film selections in `cinematic_favorite_movies`, keyed by stable TMDB IDs. Optional selection labels and IDs are stored together as JSON arrays. Row-level policies restrict reads and deletion to the owner. One database function replaces the four film rows and updates preferences atomically. The signup age checkbox is self-attestation. Profiles remain private in this milestone.

The [SQL access checks](supabase/tests/private_cinematic_profiles.sql) can run against a disposable local Supabase database after applying the migration. They cover owner access, cross-account isolation, anonymous rejection, adult self-attestation, atomic saves, and cascade deletion.

### Film artwork

The sample profile uses archival posters marked public domain in the United States on Wikimedia Commons. On the landing page, the four posters move independently and settle into a film strip as you scroll. A page progress line and one-time section reveals respect the operating system’s reduced-motion setting.

- [His Girl Friday](https://commons.wikimedia.org/wiki/File:His_Girl_Friday_(1940_poster).jpg)
- [The General](https://commons.wikimedia.org/wiki/File:The_general_movie_poster.jpg)
- [Night of the Living Dead](https://commons.wikimedia.org/wiki/File:Night_Of_The_Living_Dead_(1968)_-_Poster.jpg)
- [The Kid](https://commons.wikimedia.org/wiki/File:The_Kid_(1921)_poster.jpg)

The original [TMDB logo by Travis Bell](https://commons.wikimedia.org/wiki/File:Tmdb.new.logo.svg) is used without modification under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Milestone 4 · Cinematic compatibility

Open `/compatibility` and compare two fictional profiles. Change the scoring method to see how ranked favorites and additional preference signals affect the overlap label. The internal cutoffs are 0.15, 0.40, and 0.70. Zero means no overlap. The bands are descriptive and uncalibrated. The demo accesses no accounts, records no events, and uses fictional preferences.

| Method | Signals |
| --- | --- |
| Shared overlap | An equal-weight average of movie and genre Jaccard similarity |
| Weighted preferences | Ranked films 55, genres 25, directors 12, and characters 8 |

For each signal, Jaccard similarity is shared weight divided by union weight. The weighted method assigns ordered film picks weights of 4, 3, 2, and 1. Stable IDs define overlap, so duplicated labels and copied selections do not inflate the result. When a signal is missing from either profile, the score averages the remaining signals and reports the share of configured weight covered. Actual disagreement contributes zero. With no comparable signals, the score is absent. In persisted onboarding data, character IDs currently represent cast credits, so scoring them would compare the same credit rather than linking characters across adaptations.

Run `npm test` with Node 22.18 or newer to verify scoring, cold starts, duplicate handling, symmetry, and the synthetic ordering example. Maya and Jordan tie Maya and Lee under the overlap baseline. The weighted method ranks Jordan higher because of the shared top-ranked film and additional preference evidence. This example tests the intended ordering; real-world ranking quality and mutual interest still require observed data and evaluation.

## Milestone 5 · Discovery demo

Open `/discover` to browse as one of four fictional profiles. Candidates are ordered by the weighted compatibility score. A pass or like removes that candidate from the current profile’s queue. To try a match, browse as Maya and like Jordan, then switch to Jordan and like Maya. Matches appear for both profiles. All choices are in memory for the current page visit. **Reset demo** clears them.

This demo uses no Supabase data and writes no account or interaction records. Real discovery remains pending live Auth checks, profile visibility and eligibility rules, blocking, and database-backed interaction policies.

### Public Letterboxd favorites

In the profile builder, **Import from Letterboxd** accepts a username or full public profile URL when configured. It reads the ordered Four Favorites, previews them, and applies the selected films to the top four when confirmed. A film needs a unique title-and-year match from TMDB. Unmatched films can be searched for manually. Import does not create a reelationship account.

[Letterboxd API access](https://letterboxd.com/api-beta/access/) is by application. Once approved, add `LETTERBOXD_CLIENT_ID` and `LETTERBOXD_CLIENT_SECRET` to `.env.local` alongside `TMDB_READ_ACCESS_TOKEN` and restart the app. The importer uses the [documented public API flow](https://api-docs.letterboxd.com/). Letterboxd sign-in would require an authorized identity integration.

### Shared-genre scenes

Comparison and discovery cycle through 26 illustrated scenes across nine genre families. Comparison examples include **Sam + Avery** for sci-fi, **Maya + Jordan** for romance, and **Casey + Avery** for action. Use **Next scene** to advance through their shared genres. Reduced motion shows a still illustration. Unsupported or unshared genres do not produce a scene.
