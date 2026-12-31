<p align="center">
  <img src="public/icon.svg" alt="" height="64">
</p>

<h1 align="center">Survive the Crash</h1>

<p align="center">
  <strong>Run an investment firm through 30 real market crashes.</strong><br>
  From the railroad panic of 1873 to the tariff crash of 2025. The prices are real, the events are real, and the money belongs to your clients.
</p>

<p align="center">
  <a href="https://survivethecrash.vercel.app"><strong>Play now</strong></a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#where-the-numbers-come-from">The data</a> ·
  <a href="#license-and-credits">License</a>
</p>

<p align="center">
  <a href="https://github.com/nkbigmoney/survivethecrash/actions/workflows/ci.yml"><img src="https://github.com/nkbigmoney/survivethecrash/actions/workflows/ci.yml/badge.svg" alt="Tests"></a>
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-8-646cff" alt="Vite 8">
  <img src="https://img.shields.io/badge/framework-none-d62839" alt="No framework">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="MIT License">
</p>

<p align="center">
  <a href="https://survivethecrash.vercel.app"><img src="docs/ad.gif" alt="Survive the Crash: 30 crashes, real prices" width="640"></a><br>
  <sub><a href="docs/ad.mp4">Watch in HD (MP4)</a></sub>
</p>

## Why Survive the Crash

Every crash looks obvious on a chart afterward. I wanted to know what it feels like when you can't see the rest of the line and people are calling to ask for their money back.

## Screenshots

![The front page, with 155 years of the American market and every crash in red](brand/shots/home.png)

| 1929 | 1987 |
| --- | --- |
| ![The Great Crash in a 1920s ticker office](brand/shots/1929.png) | ![Black Monday on a 1980s terminal](brand/shots/1987.png) |
| **1973** | **2008** |
| ![The oil shock on a 1960s quote board](brand/shots/1973.png) | ![The housing crash on a modern screen](brand/shots/2008.png) |

| 1873 | The daily crash, on a phone |
| --- | --- |
| ![The railroad panic, engraved like a banknote](brand/shots/1873.png) | <img src="brand/shots/phone.png" alt="A daily crash on a phone, with no dates" width="230"> |

![The settings panel, with a firm's name, crest and color, and six styles for the desk](brand/shots/settings.png)

![The guide, pointing at the three stars and waiting for you to press Next](brand/shots/guide.png)

## Features

**Learn it in a minute**
- **A one-time guide** walks you around the front page, then the desk. It lights up one thing at a time and waits while you try it.
- **It's a practice run**, so nothing you press counts. Press **?** at the desk to see it again.

**Run the firm**
- **Choose your size, choose your difficulty.** A small firm has patient clients and savings to fall back on. A giant one has clients who leave fast, little saved, and orders so big they push prices against you. Prices and stars work the same for all three.
- **Pick a crash** on a chart of the American market since 1871.
- **Manage the money.** Split it between industries, government bonds, gold and cash, and decide whether to borrow. The clock keeps running while you do.
- **Keep your clients.** They leave if you lose too much, fall far behind the market, break a promise or sit in cash for months.
- **Run the office.** Fees pay for rent and staff. When client money shrinks, so do the fees.

**Make it yours**
- **Name your firm** and give it a crest and a color. The name goes on your desk, your results and what you share.
- **Choose the look:** let the desk match the year, or keep one style for every crash. There's a dark mode, color-blind friendly colors and an option for less movement.
- **A record player** in the corner with eight records, from jazz and ragtime to rap beats and EDM. The music gets darker as the market falls, and sounds like it's in the next room while the clock is stopped.
- **Choose how it plays:** turn on sound effects, stop the clock only for decisions, hide the ticker or skip the slow motion on wild days.
- **House rules** make a run harder: no borrowing, no calling clients, or one trading day a month. Your result says you kept them.

**Live through it**
- **295 real events** on the days they happened. Many come with a decision, like whether to pay a line of worried clients or lock the doors.
- **The rules of the time.** Gold is off limits from 1933 to the end of 1974, you can borrow far more in 1929 than in 1962, and trades cost more in the past.
- **Five eras, five looks**, from an engraved banknote to a 1980s terminal.

**Play for something**
- **Three stars:** stay open, beat doing nothing by more than 1.5 points, and never be down more than half as much as the market. They light up while you play, and a dashed line on the chart shows where doing nothing would have left you.
- **Daily crash:** one crash a day with no dates or headlines, the same for everyone. Survive it, then guess which one it was.
- **Challenge a friend.** Finish a crash and send a link. They get the same crash, the same size firm and the same house rules, and at the end both of your lines go on one chart. They can send theirs back too. The whole run is packed into the link, so nothing is uploaded.
- **15 badges**, such as Steady hands for making it through without a single trade.
- **A replay of your run** plays the whole crash back in a few seconds and marks your best and worst moves, with what each one made or cost you.
- **Every ending** compares you with three simple plans and explains what really happened.
- **Sign in with Google** (optional) and your stars and badges follow you to every device.

## Where the numbers come from

| What | Source |
| --- | --- |
| Daily returns for 12 industries and the whole market, 1926 on | [Kenneth R. French Data Library](https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html), copyright Eugene F. Fama and Kenneth R. French |
| Japanese stocks, in dollars | Same library, Bloomberg data |
| Monthly prices, dividends and long-term rates since 1871 | [Robert Shiller](https://shillerdata.com), through [datasets/s-and-p-500](https://github.com/datasets/s-and-p-500) |
| Interest rates | [FRED](https://fred.stlouisfed.org): `DGS10`, `LTGOVTBD`, `M13002US35620M156NNBR` |
| Gold | [datasets/gold-prices](https://github.com/datasets/gold-prices), monthly averages |

**What's real and what isn't:**
- Market, industry and cash returns are the published numbers.
- Bond returns are worked out from interest rates. Before 1962 only monthly rates exist, so they're smoothed between months.
- The seven crashes before 1929 move a month at a time and have one stock choice, because that's what the records allow.
- Industry names are simplified. "Office machines" in 1929 and "Technology" in 2000 are the same category in the data.
- Clients, the office and their reactions are made up. Nothing you do changes prices.

It's a history game, not investing advice.

## Challenges I worked through

**Hiding in cash was too easy.** When I had simple bots play every crash, the one that sold everything on day one earned three stars almost everywhere. Now clients leave a manager who does nothing, except while the market is actually crashing.

**Getting the bond math right.** My first version left out the interest between coupon dates, so bonds barely earned anything in the 1870s. Checking the totals against the interest rates caught it.

**Old records are thin.** Instead of making up daily prices for 1873, those crashes run monthly and say so.

**A chart that jumped.** Prices only change once a day, so the line moved a few times a second and looked jerky, even though the page ran at full speed. Now it glides from one day to the next on every frame. The colors and sizes it used to look up on every draw are remembered instead.

## Tech stack

- TypeScript and [Vite](https://vite.dev), with no framework
- Canvas for the chart and the ticker tape
- The Web Audio API for the music and sounds, with no audio files
- [Vitest](https://vitest.dev) for tests
- [Vercel Functions](https://vercel.com/docs/functions) and private [Vercel Blob](https://vercel.com/docs/vercel-blob) storage, only for sign-in, saved stars and problem reports
- [Google Identity Services](https://developers.google.com/identity/gsi/web) for sign-in

## Getting started

You'll need **Node.js 22.18 or newer**.

```bash
git clone https://github.com/nkbigmoney/survivethecrash.git
cd survivethecrash
npm install
npm run dev
```

Open the address it prints. There are no keys to add. Sign-in stays hidden, and stars are saved in the browser.

## Rebuilding the data

The finished data is in `public/data/`. To rebuild it, put these in `.cache/` and run `npm run data`: the French library's daily CSVs as `ind12.csv` (12 industries), `ff3.csv` (3 factors) and `japan.csv` (Japan 3 factors), the FRED files as `DGS10.csv`, `LTGOVTBD.csv` and `paper.csv`, and `shiller.csv` and `gold.csv` from the datasets above.

## Deploy to Vercel

Import this repository at [vercel.com/new](https://vercel.com/new) and press **Deploy**. Every push to `main` then redeploys automatically.

## Sign in with Google (optional)

| Variable | What it does |
| --- | --- |
| `GOOGLE_CLIENT_ID` | The OAuth **Web application** client ID from Google Cloud. Not a secret. |
| `BLOB_READ_WRITE_TOKEN` | Added by Vercel when a **private** Blob store is connected to the project. |
| `SESSION_SECRET` | Optional. Signs the sign-in cookie. If unset, the Blob token is used. |

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project. Open **Google Auth Platform**, choose **External**, and fill in the **Branding** page with your home, privacy and terms pages. Then under **Audience** press **Publish app**.
2. Under **Clients**, create a **Web application** client and add `https://YOUR-SITE` as an **Authorized JavaScript origin**.
3. Put the client ID in `GOOGLE_CLIENT_ID` on Vercel and redeploy.

## Privacy

- There are no ads, tracking or analytics. Without signing in, stars and badges stay in your browser.
- Signing in stores them privately under a Google account number. Your email and picture are never stored, and you can delete everything from your account window. See the [privacy page](https://survivethecrash.vercel.app/privacy) and [terms](https://survivethecrash.vercel.app/terms).
- **Report a problem.** The link at the bottom of the site sends a message to the owner's private inbox, with the page and the kind of browser. No name or account is sent.

## Project layout

```
index.html              the page and its opening animation
src/
  crashes.ts            all 30 crashes: events, industries, the rules of the time
  asks.ts               the decisions, and what each answer does
  engine.ts             every rule of the game, with no screens
  game.ts               the desk you play at
  chart.ts              the big chart
  end.ts                the ending
  home.ts               the front page
  tour.ts, guide.ts     the guide, and what it says
  daily.ts              which crash comes up each day
  size.ts               choosing how big your firm is
  badges.ts             the badges and how to earn them
  replay.ts             scores your moves for the replay
  store.ts, merge.js    saved progress, and combining two devices
  account.ts            Google sign-in and syncing
  report.ts, inbox.ts   "Report a problem" and the owner's list
api/                    sign-in, saved stars and reports
scripts/
  data.mjs              builds the prices from the sources above
  bots.mjs              five simple plans play every crash, to check the balance
public/data/            the prices
brand/                  source of the ad, screenshots and share images
tests/                  unit tests
```

## Tests

```bash
npm test
npm run bots
npm run build
```

The 42 unit tests cover famous days in the data, event dates, trading and borrowing, margin calls, firm sizes, the replay, stars, every badge, the daily crash, merging progress across devices, problem reports, and sign-in with Google and storage faked.

## License and credits

The code is released under the [MIT License](LICENSE). The prices belong to their sources: the Kenneth R. French Data Library is copyright Eugene F. Fama and Kenneth R. French, and the long-run prices are Robert Shiller's. Fonts are Archivo, Old Standard, Limelight, Bowlby One and IBM Plex Mono, under the SIL Open Font License.

Made by [Nitin Kalluru](https://nitinkalluru.vercel.app)
