# Survive the Crash

A browser game: run an investment firm through 19 real market crashes, 1873 to 2025. Live: https://survivethecrash.vercel.app (every push to `main` deploys)

## Goals
- Every major market crash since 1873, with real dated events, things to manage and an interface that changes with the era
- Work straight on `main`. No added cost
- Plain English, no em dashes in the text. Don't call it the first or only game of its kind

## How it works
- `src/crashes.ts`: every crash, its real dated events, industries, rules of the time. `src/asks.ts`: the decisions. They change clients and the office, never prices
- `src/engine.ts`: all the rules, no screens. `s.unit` is performance; client money moving in or out never changes it
- `src/game.ts` the desk, `src/chart.ts` the chart, `src/end.ts` the ending, `src/home.ts` the front page, `src/store.ts` progress (localStorage `survivethecrash`)
- `src/style.css`: one theme per era: `note` (1873 to 1920), `tape` (1929 to 1940), `board` (1962 to 1975), `term` (1980 to 2003), `web` (2007 on)
- `scripts/data.mjs` builds `public/data/*.json`, `src/facts.json` and `src/line.json` from `.cache/` (not committed; sources in the README)
- `src/account.ts` and `api/` are Google sign-in, saving stars and "Report a problem". `src/merge.js` is the shape of saved stars, used by both sides. The session cookie is `sc_session`. An unfinished game stays in the browser and isn't sent
- Vercel needs `GOOGLE_CLIENT_ID` and a private Blob store. The sign-in button hides itself without them. `api/_owner.js` holds a one-way fingerprint of the maintainer's Google account, who gets a Reports tab
- `npm test` (31 tests, including famous days), `npm run bots` (balance check; run it after changing any rule)

- `src/daily.ts` deals one mystery crash a day by the visitor's own date, the same for everyone. Changing `POOL` or `deal` changes every day's crash
- `src/badges.ts`: badges with `from` are worked out from results. Those with `run` are saved in `badges` when a run ends. A test proves each can be earned

- Reloading picks the saved game back up. `s.seen` is the last event the player finished with, so an unanswered decision comes back. `record()` in `end.ts` saves the result the moment a run ends

## Opening animation
The logo's line falls, climbs back, and glides into the header. It plays on the first page of a visit only, never with reduced motion, and never blocks a click. It lives in `index.html` so it starts before the rest loads.

## Smoothness
The owner asked for smoother play, so protect this.
- `glide()` in `game.ts` moves the chart between days on every frame. The rules still step one whole day at a time
- `chart.ts` keeps the canvas size and colors in `kitOf()`. Don't read styles or sizes while drawing
- `paint()` only writes text that changed. Bars move with `transform`, not `width`

## Rules to keep
- Prices are real and are never edited or invented. If records are monthly, the crash runs monthly
- Events must be true, on their real dates. Check new ones against a source
- Keep the credit to Kenneth French, Robert Shiller and FRED, and "not investing advice"

## Not done
- Not tried in Safari or on a real phone. No history or finance teacher has checked the events

## Pictures and the ad
`npx vite --port 5199`, then `node brand/render.cjs` (`stills` or `ad` for just one). README pictures are in `brand/shots/`, wide ones in `docs/brand/`
