# Reelationship

Reelationship is a movie-based dating app in development. The goal is to help people connect through their favorite films, genres, characters, and stories.

## Milestone 1

The landing page introduces cinematic profiles and shows an example of how shared movie preferences could start a conversation. The navigation includes a read-only example at `/preview`. The profiles, films, and compatibility example are fictional. This milestone requires no API credentials or database.

The existing stack uses Next.js App Router, React, TypeScript, and Tailwind CSS. The landing page and preview share typography, colors, navigation, and a cinematic profile component. The hero film strip and fictional poster designs are rendered in CSS.

## Run locally

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Follow **How it works** and **Compatibility** to their sections, then choose **Explore preview**. On `/preview`, check that Maya’s four posters appear and **Back to home** returns to the landing page. At a narrow viewport, check that the navigation and cards fit without horizontal scrolling. Use Tab and Enter to test the skip link and navigation.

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
