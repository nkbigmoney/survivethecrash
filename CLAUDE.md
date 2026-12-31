# Survive the Crash

A browser game: run an investment firm through 30 real market crashes, 1873 to 2025. Live: https://survivethecrash.vercel.app (every push to `main` deploys)

## Goals
- Every major market crash since 1873, with real dated events, things to manage and an interface that changes with the era
- Work straight on `main`. No added cost
- Plain English, no em dashes in the text. Don't call it the first or only game of its kind

## How it works
- `src/crashes.ts`: every crash, its real dated events, industries, rules of the time. `src/asks.ts`: the decisions. They change clients and the office, never prices
- `src/engine.ts`: all the rules, no screens. `s.unit` is performance; client money moving in or out never changes it
- `src/game.ts` the desk, `src/chart.ts` the chart, `src/end.ts` the ending, `src/home.ts` the front page, `src/store.ts` progress (localStorage `survivethecrash`)
- `src/style.css`: one theme per era: `note` (1873 to 1920), `tape` (1929 to 1946), `board` (1957 to 1973), `term` (1980 to 2000), `web` (2008 on). Small cards on the front page wear them too
- `scripts/data.mjs` builds `public/data/*.json`, `src/facts.json` and `src/line.json` from `.cache/` (not committed; sources in the README)
- `src/account.ts` and `api/` are Google sign-in, saving stars and "Report a problem". `src/merge.js` is the shape of saved stars, used by both sides. The session cookie is `sc_session`. An unfinished game stays in the browser and isn't sent
- Vercel needs `GOOGLE_CLIENT_ID` and a private Blob store. The sign-in button hides itself without them. `api/_owner.js` holds a one-way fingerprint of the maintainer's Google account, who gets a Reports tab
- Difficulty is the size of the firm: `SIZES` in `engine.ts`, `sized()` applies it, `src/size.ts` is the picker. Medium is the original game. The daily crash is always medium, so it's the same for everyone. Results keep the most stars per size in `by`; ones from before sizes count as medium
- `src/replay.ts` scores each move for the ending: against leaving the money in cash, from the day it was made until it was undone. `s.moves` records them. A test proves the scores add up to the gap between you and doing nothing, so keep that true after changing `trade()` or `step()`
- `npm test` (58 tests, including famous days), `npm run bots` (balance check; run it after changing any rule, with `-- 0`, `-- 1` and `-- 2` for each size)

- `src/daily.ts` deals one mystery crash a day by the visitor's own date, the same for everyone. Changing `POOL` or `deal` changes every day's crash
- `src/badges.ts`: badges with `from` are worked out from results. Those with `run` are saved in `badges` when a run ends. A test proves each can be earned

- `src/challenge.ts` packs a finished run into a link (`#/vs/<run>`), and `src/versus.ts` is its screens. `#/vs/<reply>/<first>` shows two runs on one chart. No server is involved. `unpack()` is the only way in: links come from strangers, so it checks everything and the name goes on the page as text. If the format changes, raise the version byte, because old links are out there
- A challenge fixes the size and house rules for that run (`s.vs`), without changing the player's own settings. Mystery and daily challenges never show the year before the guess. Someone who has never played gets the guide first, and its first card says who challenged them (`dare` in `src/guide.ts`). `save.sent` remembers which links came from this browser, so it knows which line is "You"

- Reloading picks the saved game back up. `s.seen` is the last event the player finished with, so an unanswered decision comes back. `record()` in `end.ts` saves the result the moment a run ends

## Settings
- `src/prefs.ts` has the choices, defaults and `cleanPrefs()`. `src/settings.ts` is the panel, `src/look.ts` the crest and what the page wears, `src/sound.ts` the sounds (made with Web Audio, no files). They're saved as `prefs` in this browser only and never sent to the account; if that changes, change the privacy page
- Set the page's look with `dress()`, never `document.body.className`, or the player's style, dark mode and colors are lost
- House rules are copied to `s.rules` when a run starts, and enforced in `engine.ts`. They may only make the game harder. The daily crash ignores them
- Firm names are typed by people, so only ever put them on the page as text

## Music
- `src/band.ts` is the instruments and the eight records, written as notes and played live. `src/music.ts` decides what plays and when, `src/player.ts` is the record player in the corner
- Seven tunes are original. The classical one is Grieg's "In the Hall of the Mountain King" (1875, public domain). Never copy a tune that's still under copyright
- `music.scene(0 to 2, quiet)` tells it how bad the market is and whether the clock is stopped. With "Match the year" it follows the look of the page, so a mystery crash never gives away its year
- It starts at the visitor's first press, because browsers don't allow it sooner. Their choice is kept in `prefs`. New records go in `SONGS`, `RECORDS` and maybe `FOR`; set `gain` so they're about as loud as the others

## The guide
`src/tour.ts` lights up one part of the page at a time; `src/guide.ts` is what it says. It runs once: `greeted` for the front page and `toured` for the desk, both kept in this browser. At the desk it runs on a practice copy (`practice` in `game.ts`), then puts the real game back. A step with `wait` lets people use the lit part and says `then` once they have. If you add a control to the desk, add a step.

## Adding a crash
Add it to `CRASHES` in date order, run `npm run data`, then `npm test` and `npm run bots`. Every event needs its own trading day, not the first or last. Update the counts in `README.md`, `index.html`, `brand/brand.html` and the tests, then redraw the pictures. It also changes which daily crash comes up.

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
