# Reelationship

Reelationship is a movie-based dating app in development. The goal is to help people connect through their favorite films, genres, characters, and stories.

## Milestone 1

The landing page introduces cinematic profiles and shows an example of how shared movie preferences could start a conversation. The primary call to action opens a read-only onboarding preview at `/preview`. The profiles, films, and compatibility example are fictional. This milestone requires no API credentials or database.

The existing stack uses Next.js App Router, React, TypeScript, and Tailwind CSS. The landing page and preview share typography, colors, navigation, and a cinematic profile component. The hero film strip and fictional poster designs are rendered in CSS.

## Run locally

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Follow **How it works** and **Compatibility** to their sections, then choose **Preview a cinematic profile**. On `/preview`, check that Maya’s four posters appear and **Back to home** returns to the landing page. At a narrow viewport, check that the navigation and cards fit without horizontal scrolling. Use Tab and Enter to test the skip link and navigation.

```sh
npm run lint
npm run build
```
