# The Purple Helm

A free, always-current home base for your fantasy football league, built on the [Sleeper API](https://docs.sleeper.com/). No backend, no database, no per-user cost — it's a static site that talks to Sleeper directly from each visitor's browser.

## What's in here

- **This Week** (`/`) — live-ish scoreboard for the current week, top score / closest game / blowout highlights, head-to-head history for this week's actual pairings, a standings snapshot, and a power rankings teaser.
- **Standings** (`/standings`) — full current-season standings (switchable by year), full power rankings, and all-time combined standings.
- **History** (`/history`) — notable records (highest single-week score, longest win streak, biggest blowout/upset, closest game), every season's champion, and per-season detail: final standings, playoff bracket, and draft board.
- **Trophies** (`/trophies`) — auto-calculated trophy case (Champion, Toilet Bowl, Cursed, Highest Scorer, Closest Loss, Most Points Left on Bench, Biggest Upset), viewable by season or by manager.
- **Managers** (`/managers`, `/managers/:id`) — directory and individual profile pages with all-time record, trophy case, year-by-year history, and draft-position tendencies.

Everything is calculated live from Sleeper data — nothing is hardcoded per season, so it keeps working automatically as your league plays out and re-ups in future years.

## How "always up to date" works

- The site refetches the current week's data **every 3 minutes** automatically while someone has the page open (`REFRESH_INTERVAL_MS` in `src/config.js`).
- Completed seasons/weeks are cached in the browser for a long time (they don't change), so the site stays fast and stays well under Sleeper's rate limits.
- There's nothing to redeploy week to week — since data comes live from Sleeper, next season's games and even next year's re-upped league (via Sleeper's `previous_league_id` chain) show up automatically. You only need to redeploy if you change the code/design itself.

## Running it locally

```bash
npm install
npm run dev
```

Then open the local URL it prints.

## Deploying for free

This is a static site (just HTML/JS/CSS after building) — any free static host works. **Cloudflare Pages** is the easiest for a small private league site:

1. Push this folder to a GitHub repo (can be private).
2. In [Cloudflare Pages](https://pages.cloudflare.com/), "Create a project" -> "Connect to Git" -> pick the repo.
3. Build settings: **Build command** `npm run build`, **Build output directory** `dist`.
4. Deploy. You'll get a free `*.pages.dev` URL instantly, and can attach a custom domain later for free too.

Cloudflare's free tier easily handles a 10-14 person league with game-day traffic spikes — you're nowhere near its limits.

**Alternatives**, if you'd rather not use Cloudflare:
- **GitHub Pages** — free, but you'll need a small GitHub Action to run `npm run build` and publish `dist/`. Ask me and I can add that workflow file.
- **Netlify** — same idea as Cloudflare Pages, drag-and-drop the `dist/` folder or connect the repo.

### Restricting access to league members only

You said a shared public view is fine (no logins needed), so there's nothing built in. If you'd rather it not be indexed/discoverable:
- Just don't publish the URL anywhere public — share the link directly with your 10-14 members.
- Cloudflare Pages also offers free "Cloudflare Access" if you want a simple email-allowlist gate later — ask and I can wire that up.

## Customizing

- **League ID / name**: `src/config.js`
- **Colors, fonts**: `tailwind.config.js` (`helm` color palette, `display`/`body`/`mono` font families)
- **Trophy rules**: `computeSeasonTrophies()` in `src/api/leagueData.js` — add a new trophy by pushing another object with `{ id, label, tone, ownerId, manager, valueLabel }`.

## Not built yet (possible next steps)

- Transaction feed / trade grading (you said auto-calculated only for now — this would need manual grading input, which you opted out of).
- Weekly recap/newsletter generator.
- A visual (bracket-graphic) playoff bracket — currently a clean round-by-round list instead.

Happy to add any of these — just ask.
