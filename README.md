# DRIFTLIGHT

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/mr1229751/makefun-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/mr1229751/makefun-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A space exploration game for the browser. You are the survey skiff
**Kestrel**, alone in the Vesper Reach. Three colony beacons have gone dark;
recover their cores and bring them home.

**Play:** serve `game/` with any static file server and open `index.html`
in a desktop browser. No build step, no network, nothing to install.

- Click a site to select it; double-click or press Enter to jump. Jumps burn
  fuel by distance.
- In orbit: **Scan** to reveal a site's secret, then **Harvest** samples,
  **Salvage** wrecks or **Study** anomalies.
- Sell samples at stations to buy fuel and hull repairs.
- Follow the `? SIGNAL` markers to the three lost beacon cores, recover them
  all, and return to Halcyon Station. Run dry away from a station — or lose
  the hull — and the voyage ends.

Everything is logged in the captain's log beside the map, and the end screen
tells the voyage back from it.

**Hand-in:** `node main.ts` copies `game/` and `screenshots/` to `/output`
(or `$MAKEFUN_OUTPUT_DIR`) and writes the `dossier.json` the judge reads,
using the vendored library in `vendor/makefun-game.ts`.

MIT licensed — see `LICENSE`.
