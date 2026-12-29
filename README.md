# Firepitt: Feel the Heat

A mobile web game for [Firepitt](https://firepitt.co.uk). Plain HTML, CSS and JavaScript, with no build step.

Play: https://play.firepitt.co.uk (staff: https://play.firepitt.co.uk/staff)

## Edit the menu and difficulty

Everything you'd want to change is in **`js/data.js`**. You can edit it on GitHub (pencil icon), commit, and the live site updates in a minute or two.

| To change | Edit |
| --- | --- |
| A price or name | `price`, `name` and `short` (the small label) in `GRILL`, `BUILT`, `SIDES`, `DIPS`, `DESSERTS`, `DRINKS`, `MEAL`, `FEASTS` |
| How long food cooks | `cook`: seconds until perfect |
| How forgiving the grill is | `window`: seconds it stays perfect, and `CHAR_TIME` before it burns |
| How busy a shift is | `gap` in `LEVELS`: seconds between customers. Lower is harder |
| How long customers wait | `patience` in `LEVELS`. Lower is harder |
| Star scores | `goals` in `LEVELS`: points for 1, 2 and 3 stars |
| What a shift serves | The `grill`, `glazes`, `sides`, `built` and similar lists in `LEVELS` |
| Regulars like Gary | `REGULARS`: names, lines, order size and patience. `regulars` in `LEVELS` says who visits each shift |
| Customer names | `CUSTOMERS`: add or remove any name |
| Where the order button goes | `LINKS` |
| Endless mode | `ENDLESS`: `gapMin` and `patienceMin` are the hardest it gets |
| Upgrade prices | `costs` in `UPGRADES` |

A brand new dish also needs a drawing with the same id in `js/art.js`.

After changing difficulty, `node tools/balance.mjs` plays every shift with bots of four speeds and shows how often each wins and gets 3 stars.

## In-store rewards

| To change | Edit |
| --- | --- |
| Target score, first shift that counts, days until expiry, reward wording | `REWARDS` at the top of `js/data.js` |
| Test mode or real rewards | `REWARDS_LIVE` in `wrangler.jsonc`: `"off"` or `"on"` |
| Staff PIN | Cloudflare: Workers & Pages > firepitt-game > Settings > Variables and Secrets > `STAFF_PIN`. Changing it logs everyone out |
| Terms and privacy notice | `pages/terms.html` and `pages/privacy.html`. Update them if you change the rules above |

To try it quickly while rewards are off, open https://play.firepitt.co.uk/?test and score 500 on any shift. The server ignores that link once rewards are live.

Test codes start with `TEST` and never become valid, even after rewards go live. Secrets live only in Cloudflare, never in this repo.

How a win is checked: the server notes when a shift starts, then refuses scores too high for that shift or that amount of time. This stops simple cheating, not a determined expert. The place for the later one-per-person mobile check is `worker/person.js`.

## Rules in short

Score is order value plus tip. Tips grow with perfect cooking, speed and the Heat combo (up to x5). A shift starts with 3 stars. Each wrong or late order loses one, and the score sets how many you can keep.

## Files

- `js/game.js` rules, `js/kitchen.js` kitchen drawing and taps, `js/art.js` illustrations, `js/main.js` screens and tutorial, `js/audio.js` sound effects, `js/music.js` music, `js/save.js` saving
- `js/rewards.js` player rewards, `worker/` the server, `pages/` staff page, terms and privacy, `migrations/` database tables
- `tools/make_logo.py` makes the transparent logo and icons from `firepitt-logo.png`
- `tools/social.html` is the source of the social preview image

Progress is saved in the browser under keys starting `firepitt_`. The music is original, generated in code with no samples or recordings. There are no ads, tracking or payments. Fonts are hosted in the repo (SIL Open Font License and Apache License 2.0).

## Running and deploying

Needs Node 22. `npm install`, copy `.dev.vars.example` to `.dev.vars`, then `npm run dev` and open http://localhost:8787. `npm test` checks the rewards while that is running.

`wrangler.jsonc` holds the Cloudflare setup. `tools/build.mjs` runs on every deploy: it copies the public files to `dist/` and works out the highest believable score for each shift from `js/data.js`. Database changes go in `migrations/`.
