# Git Receipt

A GitHub activity receipt generator. Enter a public GitHub username and a
year, and get a thermal-receipt-style statement of what that account shipped
that year — repos, stars, pull requests, commits, contribution streaks — with
a PNG you can download and share. No sign-in, no fabricated numbers: anything
estimated (weekend/late-night commits) is marked with `~` and footnoted.

## Stack

- **Frontend:** vanilla JS + HTML, built with Vite (`public/` as root, proxying
  `/api` to the backend).
- **Backend:** Node + Express, talking to the GitHub REST and GraphQL APIs.
- **Export:** html2canvas, capturing only the receipt node.

No framework, no build step beyond Vite, no unnecessary dependencies.

## Setup

```bash
npm install
```

Create a `.env` file in the project root (never commit this):

```
GITHUB_TOKEN=ghp_your_personal_access_token
PORT=3000
```

The token needs no special scopes for public data — a classic PAT with no
scopes checked, or a fine-grained token with public-repo read access, is
enough. It's used server-side only and is never sent to the browser.

## Running locally

Two processes, in two terminals:

```bash
npm run server   # Express API on http://localhost:3000 (auto-restarts on change)
npm run dev       # Vite dev server, usually http://localhost:5173
```

Open the Vite URL. The frontend's `/api/*` calls are proxied to the Express
server, so both need to be running.

## Building for production

```bash
npm run build     # outputs a static build to dist/
npm run preview   # serves that build locally to sanity-check it
```

The build only covers the frontend in `public/`; the Express server still
needs to run separately (`npm start`) and serve its own `/api` routes,
wherever you deploy it.

## Features

- Three colour palettes (Forest, Oxblood, Carbon) and an independent
  dark/light theme, both remembered between visits.
- A receipt itemising: total repos, repos opened that year, stars, top
  language, PRs opened/merged, commits, total contributions, longest and
  current streak, and estimated weekend/late-night commits (marked `~`).
- An empty "prints here" tray until real data loads — never placeholder
  numbers.
- Loading and error states in the printer tray (invalid username, user not
  found, API errors).
- PNG export of just the receipt, at 3x scale, after web fonts finish loading.
- Responsive from ~360px phones up to desktop.
- Respects `prefers-reduced-motion`.

## Project structure

```
public/
  index.html
  css/            tokens, base, layout, components, receipt, motion
  js/
    app.js        form handling, fetch, state machine, PNG export
    render.js      builds the receipt's markup from backend data
    stats.js       repository / contribution / commit-estimate math
    receipt.js     receipt id + timestamp
    theme.js       palette + theme switching, localStorage
    ui.js          year dropdown
  fonts/          self-hosted IBM Plex Mono + Big Shoulders (OFL-licensed)
server/
  index.js        Express app, routes, in-memory response cache
  github.js       GitHub REST + GraphQL calls
```

## Known limitations

- The weekend/late-night commit split is computed in the **visitor's**
  browser timezone, not the repo author's. It's a reasonable estimate, not
  an exact figure — that's why it's marked `~`.
- GitHub's commit search API caps how many commits can be paged through;
  very active years are sampled rather than fully counted (the receipt's
  footnote says so when that happens).
- Font files are self-hosted as TTF (IBM Plex Mono 400/700, Big Shoulders
  Bold only) rather than the original design's woff2/800-weight headline,
  due to this environment's network restrictions when the project was built.
  Swapping in the official woff2 files under `public/fonts/` and updating
  the `@font-face` rules in `public/css/base.css` is a drop-in upgrade.
- There's no production deployment configured — `npm run build` produces a
  static frontend bundle; the Express API needs its own host.
