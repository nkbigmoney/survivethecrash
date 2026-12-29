<p align="center"><a href="https://survivethecrash.vercel.app"><img src="docs/ad.gif" alt="Survive the Crash: 19 crashes, real prices" width="640"></a></p>

# Survive the Crash

Run an investment firm through 19 real market crashes, from the railroad panic of 1873 to the tariff crash of 2025. The prices are real, the events are real, and the money belongs to your clients.

**Play it: https://survivethecrash.vercel.app** ([watch the ad](docs/ad.mp4))

## Why I made it

Every crash looks obvious on a chart afterward. I wanted to know what it feels like when you can't see the rest of the line and people are calling to ask for their money back.

## Screenshots

| 1929 | 1987 |
| --- | --- |
| ![The Great Crash in a 1920s ticker office](brand/shots/1929.png) | ![Black Monday on a 1980s terminal](brand/shots/1987.png) |
| **1973** | **2008** |
| ![The oil shock on a 1960s quote board](brand/shots/1973.png) | ![The housing crash on a modern screen](brand/shots/2008.png) |

## How it plays

- **Pick a crash** on a chart of the American market since 1871.
- **Manage the money.** Split it between industries, government bonds, gold and cash, and decide whether to borrow. The clock keeps running while you do.
- **React to real events** on the days they happened. Many come with a decision, like whether to pay a line of worried clients or lock the doors.
- **Keep your clients.** They leave if you lose too much, fall far behind the market, break a promise or sit in cash for months.
- **Run the office.** Fees pay for rent and staff. When client money shrinks, so do the fees.
- **Three stars:** stay open, beat doing nothing by more than 1.5 points, and never be down more than half as much as the market.
- **Mystery crash:** real prices with no dates or headlines. Survive it, then guess the year.
- **Sign in with Google** if you want your stars on every device. You never have to.
- **Every ending** compares you with three simple plans and explains what really happened.

The rules follow history. Gold is off limits from 1933 to the end of 1974, you can borrow far more in 1929 than in 1962, trades cost more in the past, and each era has its own look.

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
- The 1873, 1893, 1907 and 1920 crashes move a month at a time and have one stock choice, because that's what the records allow.
- Industry names are simplified. "Office machines" in 1929 and "Technology" in 2000 are the same category in the data.
- Clients, the office and their reactions are made up. Nothing you do changes prices.

It's a history game, not investing advice.

## Challenges

**Hiding in cash was too easy.** When I had simple bots play every crash, the one that sold everything on day one earned three stars almost everywhere. Now clients leave a manager who does nothing, except while the market is actually crashing.

**Getting the bond math right.** My first version left out the interest between coupon dates, so bonds barely earned anything in the 1870s. Checking the totals against the interest rates caught it.

**Old records are thin.** Instead of making up daily prices for 1873, those crashes run monthly and say so.

## Run it

```bash
npm install
npm run dev      # play locally
npm test         # rules, famous dates, data, sign-in and saving
npm run bots     # five simple plans play every crash
npm run build
```

## Sign-in

The site needs `GOOGLE_CLIENT_ID` (a Google web client whose authorized origin is the site) and a private Vercel Blob store. Without them the Sign in button stays hidden and stars stay in the browser. The privacy and terms pages are `public/privacy.html` and `public/terms.html`.

## Rebuilding the data

The finished data is in `public/data/`. To rebuild it, put these in `.cache/` and run `npm run data`: the French library's daily CSVs as `ind12.csv` (12 industries), `ff3.csv` (3 factors) and `japan.csv` (Japan 3 factors), the FRED files as `DGS10.csv`, `LTGOVTBD.csv` and `paper.csv`, and `shiller.csv` and `gold.csv` from the datasets above.

## Built with

TypeScript, Vite and canvas, with no framework and no tracking. Two small server functions on Vercel handle optional Google sign-in and problem reports. Fonts are Archivo, Old Standard, Limelight, Bowlby One and IBM Plex Mono (SIL Open Font License).

Made by [Nitin Kalluru](https://nitinkalluru.vercel.app)
