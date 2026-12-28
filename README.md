# Firepitt: Feel the Heat

A mobile web game for [Firepitt](https://firepitt.co.uk). Plain HTML, CSS and JavaScript, with no build step.

Play: https://neji-s.github.io/firepitt-game/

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

## Rules in short

Score is order value plus tip. Tips grow with perfect cooking, speed and the Heat combo (up to x5). A shift starts with 3 stars. Each wrong or late order loses one, and the score sets how many you can keep.

## Files

- `js/game.js` rules, `js/kitchen.js` kitchen drawing and taps, `js/art.js` illustrations, `js/main.js` screens and tutorial, `js/audio.js` sound effects, `js/music.js` music, `js/save.js` saving
- `tools/make_logo.py` makes the transparent logo and icons from `firepitt-logo.png`
- `tools/social.html` is the source of the social preview image

Progress is saved in the browser under keys starting `firepitt_`. The music is original, generated in code with no samples or recordings. There are no ads, tracking or payments. Fonts are hosted in the repo (SIL Open Font License and Apache License 2.0).

To run it locally: `python3 -m http.server`, then open http://localhost:8000
