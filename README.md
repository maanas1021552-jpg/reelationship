# reelationship

reelationship is a movie-based dating app in development. The goal is to help people connect through their favorite films, genres, characters, and stories.

## Milestone 1

The landing page introduces cinematic profiles and shows an example of how shared movie preferences could start a conversation. The navigation includes a read-only example at `/preview`. The sample people and compatibility example are fictional. This milestone requires no API credentials or database.

The app uses Next.js App Router, React, TypeScript, and Tailwind CSS. The [Plotapp-based Framer draft](https://framer.com/projects/DeaT343ERjNhoUTKOxdW) informs the shared navigation, Google Sans typography, and light palette across the homepage, profile builder, preview, comparison, and account.

## Run locally

```sh
npm ci
npm run dev
```

Open http://localhost:3000 and choose **See how it works**. Scroll through the three steps and watch the profile preview update beside them. Choose **Build your profile** to open onboarding or **Compare film tastes** to see the fictional comparison example. At a narrow viewport, the previews appear below each step. Use Tab and Enter to test the skip link and navigation.

```sh
npm run lint
npm run build
```

## Milestone 2 · Movie search and onboarding

The landing page opens the profile builder at `/onboarding`. The live profile card fills with your posters and preferences as you add them. Pick four distinct films using movie search or a Letterboxd export. Drag the posters directly on the card to reorder them. With the keyboard, press Space on a focused poster, move it with the Left or Right Arrow, and press Space to drop it. Guest edits and progress are saved in this browser, including unfinished lists. You can optionally add genres, characters, directors, and prompts. Review shows the same card with actions to edit your top four, save to your account, or save a browser draft.

### Movie catalog

Movie search uses [Wikidata](https://www.mediawiki.org/wiki/Wikibase/API) by default and works without an API key. Its search includes records with a unique [TMDB movie ID](https://www.wikidata.org/wiki/Property:P4947), so existing favorites stay compatible. Film posters and title logos come from [Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia) where available. A typographic cover is used when the catalog lacks artwork.

To use TMDB’s wider poster catalog, add either `TMDB_READ_ACCESS_TOKEN` or the shorter v3 key as `TMDB_API_KEY` from your [TMDB API settings](https://www.themoviedb.org/settings/api) to the gitignored `.env.local` and restart the app. Credentials stay server-side. Reopen onboarding to load available TMDB posters for previously selected films.

## Milestone 3 · Accounts and private profiles

**Testing checkpoint.** The local signup form opens with the Supabase configuration. Before a public rollout, verify live signup, email confirmation, sign-out, sign-in, and private profile access with two separate accounts.

1. Create a Supabase project and enable **Email** authentication with email confirmation. Under **Authentication → URL Configuration**, set the Site URL to the exact app origin you use, such as `http://127.0.0.1:3000`.
2. In the **Confirm signup** email template, replace `{{ .ConfirmationURL }}` in the confirmation link with `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`.
3. Add the project URL and publishable key to the existing gitignored `.env.local`.

   ```dotenv
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_PUBLISHABLE_KEY=your_publishable_key
   ```

4. Run [the private profiles migration](supabase/migrations/20261203000000_private_cinematic_profiles.sql) in the Supabase SQL Editor or deploy it through your migration workflow. Restart the dev server.

In onboarding, build a profile and choose **Save private profile**. If you're signed out, choose **Save draft and go to account**, then sign in or create an account and follow the confirmation email. Returning in the same browser opens the draft at the review step so you can save it to your account. Sign out and back in, then open the profile builder and choose **Load saved profile** on the first step. On a second account, verify that it reports no saved profile. The Account page also lets you delete the profile and its saved film selections.

Supabase Auth owns email and account identity. PostgreSQL stores private preferences in `cinematic_profiles` and ordered film selections in `cinematic_favorite_movies`, keyed by stable TMDB IDs. Optional selection labels and IDs are stored together as JSON arrays. Row-level policies restrict direct reads and deletion to the owner. One database function replaces the four film rows and updates preferences atomically. The signup age checkbox is self-attestation. The discovery beta shares selected fields only after an eligible account opts in.

The [SQL access checks](supabase/tests/private_cinematic_profiles.sql) can run against a disposable local Supabase database after applying the migration. They cover owner access, cross-account isolation, anonymous rejection, adult self-attestation, atomic saves, and cascade deletion.

### Film artwork

The sample profile uses archival posters marked public domain in the United States on Wikimedia Commons. On larger screens, scrolling adds preferences and a private-save summary to the same pinned profile, while its four posters stay in place. With reduced motion, each example appears inline with its step and the page uses no animated reveals.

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

### Public Letterboxd favorites

Open **Link Letterboxd** in the profile builder. In a desktop browser, sign in to Letterboxd and click **Export Data** on its [export page](https://letterboxd.com/user/exportdata/). Choose or drop the downloaded ZIP into reelationship without unzipping it. The app reads the archive in the browser, matches the pinned favorites in order, and previews the result before you select **Use these films**. Add any unmatched favorites through movie search.

Choose **Analyze my ratings** to try the taste preview. It samples up to 12 films rated at least four stars and up to six more recent lower ratings, then looks up TMDB genre and cast credits. Film titles, release years, or identifiers go to the catalog. The ZIP, ratings, and preference calculations stay in the browser. Switch the favorite cutoff between 4, 4½, and 5 stars to compare the same sample. Higher cutoffs remove some favorite films from the calculation and keep the lower-rated comparison films. The model gives more weight to higher-billed cast and pulls estimates toward neutral when evidence is sparse. Results show sample coverage and example films. Check the genres you want to add to your profile.

[Letterboxd API access](https://letterboxd.com/api-beta/access/) is by application. Approved projects can add `LETTERBOXD_CLIENT_ID` and `LETTERBOXD_CLIENT_SECRET` to `.env.local` and restart to enable direct import. The importer uses the [documented API flow](https://api-docs.letterboxd.com/) and looks up each film by its linked TMDB ID or by title and year.

### Shared-genre scenes

The comparison example cycles through 26 illustrated scenes across nine genre families. Example pairs include **Sam + Avery** for sci-fi, **Maya + Jordan** for romance, and **Casey + Avery** for action. Use **Next scene** to advance through their shared genres. Reduced motion shows a still illustration. Unsupported or unshared genres do not produce a scene.


### Verify the movie APIs locally

With the development server running on port 3000, run `npm run check:movie-apis` to check movie search, genres, credits, and matching a pasted list of favorites. If the app has approved Letterboxd API credentials, run `npm run check:movie-apis -- your-letterboxd-username` to check direct import too.

## Milestone 5 · Invite-only discovery

The beta is closed by default. Apply the [discovery migration](supabase/migrations/20261213000000_private_discovery.sql) after the private-profile migration in a Supabase test project. In **Authentication → Users**, copy the confirmed test accounts’ user IDs. In the project’s SQL Editor, add only the accounts you intend to invite. Replace the placeholder with one actual user ID per run.

```sql
insert into reelationship_discovery.members (user_id)
values ('PASTE-USER-ID-HERE'::uuid)
on conflict (user_id) do nothing;
```

Each invited tester signs in, saves a profile with four films, and opens `/discover`. Joining the beta shares their chosen display name, top four films, and selected genres with other participating accounts. Saving new films or genres updates the shared card while they are opted in. Pausing discovery or deleting the saved profile hides the card. A deleted and recreated profile requires a fresh opt-in.

With two invited accounts in separate browser profiles, check that a single like creates no match, reciprocal likes show the match for both accounts, and a block removes it for both. Use another test pair to check **Report and block**. The feed ranks up to 100 eligible unseen cards using the existing weighted model with the shared films and genres. Accounts must have a confirmed email and an 18+ self-attestation.

Project operators can view the private moderation queue in SQL Editor and set `reviewed_at` after resolving each report. Removing a member revokes access and clears their likes and passes. Blocks and reports survive membership revocation and are removed if either account is deleted.

```sql
select viewer_id, target_id, reason, created_at
from reelationship_discovery.reports
where reviewed_at is null
order by created_at;
```

Keep the beta invite-only while running the [discovery SQL checks](supabase/tests/private_discovery.sql) on a disposable Supabase database. They cover invitation, opt-in, visibility, restricted data, reciprocal likes, blocking, reporting, and profile deletion.

## Discovery analytics and model evaluation

The consent-based measurement pipeline adds private SQL views for the discovery funnel, next-week retention, and exposure concentration. The offline Python evaluation compares two existing rankers with logistic regression on a chronological, pair-separated holdout. Run `python3 analytics/evaluate.py` for a reproducible synthetic demonstration or follow the [analytics setup and methodology](analytics/README.md) to evaluate a private beta export.

## Milestone 6 · Conversations and shared movie picks

Apply the [conversations migration](supabase/migrations/20261213180000_match_conversations.sql) after the Discovery and analytics migrations. Add two confirmed test accounts to the invite-only beta using the setup above. Use a separate browser profile for each account so both sessions stay signed in.

1. Save a private profile with four films on each account. Opt both accounts in from **Discovery**.
2. From the first account, choose a film on the other person’s card and click **Like profile**. From the second account, like back. Click **Open chat** from each account’s match list. The person whose film was liked sees the film as a conversation starter.
3. Send a message from one account and reply from the other. An open chat refreshes every four seconds while its browser tab is visible.
4. Under **Pick a movie together**, vote on one of the three films on each account. Each choice is hidden from the other person until both have voted. When the choices agree, both see the shared pick. Either person can change their vote.
5. Check **Manage this match**. Blocking or reporting immediately removes the conversation from both accounts on the next refresh. Unmatching closes the conversation, deletes its messages and votes, and keeps the pair out of each other’s feed. Pausing Discovery also hides the conversation, with access restored if both people remain eligible when they rejoin.

Conversations are text-only. The page shows the latest 60 messages. Message text stays in the private conversation schema and is excluded from product analytics. Use the [conversation SQL checks](supabase/tests/match_conversations.sql) against a disposable database to verify authorization, film-specific likes, message retries, private votes, blocking, and deletion.
