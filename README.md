# Hacktoberfest Cebu 2026

One website for every year of Hacktoberfest Cebu. The front page says what it is, how the month works, what people have built and how to take part; each earlier year has its own page of projects.

## Local development

Requires Node 22.13+.

```sh
npm ci
npm run dev
```

## Checks

```sh
npm run check
npm run lint
npm run build
npm test
```

The tests exercise the built Worker: public pages, the record of each year, old links, read-only event data, valid calendar holds, invalid dates, write rejection, and 404s. They require a successful build first.

## Content

- `content/`: the words and facts, one file per year. See `content/README.md`, also for starting a new year.
- `lib/old-links.ts`: where the addresses of the old site lead.
- `components/home-page.tsx`: the homepage, always about the newest year.
- `components/edition-page.tsx`: the page of an earlier year.
- `components/month.tsx`: the pusô that gets woven as you scroll.
- `components/weave.tsx`: one diamond per project, stacked by year.
- `app/globals.css`: the look, following the Cebu Tech Communities design system.
- `public/images/2025`: photos from the 2025 awarding. The `.webp` files are cropped from the originals.
- `/calendar.ics`: download all four tentative dates. `?date=2026-10-03` selects one.
- `/api/v1/events` and `/openapi.json`: public, read-only event information.

Registration, login, and social submission services are not connected. No attendee data is collected. Calendar downloads explicitly do not reserve a place.

## History and deployment

This site replaces two earlier ones: the original at hf.cebutechcommunities.org ([its code](https://github.com/javascriptcebu/hacktoberfest.jscebu.org)) and the October 2026 site at hf26.cebutechcommunities.org. The public record of every year was carried over, and the old addresses lead to the same content here. Signing in, submitting projects and volunteering were not carried over.

The app uses React/vinext and produces Cloudflare-compatible output. It needs no database or other service.

See `BRIEF.md` and `IMPLEMENTATION.md` for the site's first direction and the notes on sources and credits.

## Cloudflare Pages

Main address: https://hf.cebutechcommunities.org. It belongs to the `hacktoberfest-cebu-2026` Pages project, which also answers at https://hacktoberfest-cebu-2026.pages.dev.

Every push to `main` goes live, and every other branch gets its own preview address. The project's build settings are `npm run pages:build` and output folder `dist/pages`.

The Pages configuration is in `cloudflare/pages/wrangler.jsonc`. It is separate from Vite's development Worker configuration and the existing Sites preview.

```sh
npm run check
npm run lint
npm run pages:build
npm test
npm run pages:dev
```

Avoid `npm run pages:deploy`. It uploads from your computer and also changes the project's output folder to `../../dist/pages`, which makes every later build from GitHub fail. If that happens, set it back to `dist/pages` in Cloudflare.

`scripts/prepare-pages.mjs` packages the built application into `dist/pages`: public assets at the root and a bundled server in Pages' `_worker.js`. Pages Functions serve the app routes, event API, and calendar downloads. `_routes.json` lets static assets bypass Functions. No database or other service binding is needed.

Bundling the complete server first preserves Vite's references between its server and SSR modules. Pages uses the same compatibility date as the existing vinext build. The preparation script also creates a local Pages configuration pointer so Wrangler does not pick up Vite's separate Worker deployment configuration.

References: [Pages advanced mode](https://developers.cloudflare.com/pages/functions/advanced-mode/), [build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/), and [Function routing](https://developers.cloudflare.com/pages/functions/routing/).
