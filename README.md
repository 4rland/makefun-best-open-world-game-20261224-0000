# Emberlight Vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/4rland/makefun-best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/4rland/makefun-best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An open-world ramble across a valley of cinder grass, in plain 2D canvas and plain ES modules —
no build step, no library, no network request.

**Find three Sun Shards. Wake three dead beacons. The Vale lights up before you reach the third.**

| | |
|---|---|
| ![Emberlight Vale: the ring road out of Cinderpost](screenshots/1-valley.jpg) | ![The chart screen with routes, landmarks and the pin](screenshots/2-map.jpg) |
| ![Crossing the vale in the sand buggy](screenshots/3-drive.jpg) | ![The Crag Beacon waking as the third shard lands](screenshots/4-beacon.jpg) |

## The world

`4096 × 3072` world units, painted once from seed `20261224`, then walked. A ring road loops the
whole valley; spurs leave it for the stones, the farm, the mill trail and the lake causeway.

- **Cinderpost** — the town you start beside: inn, smithy, sheds, a well, lanterns that come on at dusk.
- **The Standing Stones** — nine stones on a chalk ring in the north grass. A shard waits in the middle.
- **The Windward Mill** — sails turning on the west ridge, a trail climbing to it.
- **The Lake Causeway** — a boardwalk out over the water, and the mast where a shard was left.
- **Beacons** — three tower tops: Mill Ridge, the Spire over the south road, Windward Crag in the east.
- **The sand buggy** — parked by the farm spur. Fast on the road, slow and skittish off it, so the
  route you pick is the decision the game asks you to make.

## Play

Open `game/index.html` in desktop Chrome (or `node serve.ts` and go to <http://localhost:8080>).
Click or press Enter on the title card.

| Key | On foot | Driving |
|---|---|---|
| `WASD` / arrows | walk | throttle and steer |
| `Shift` or `Space` | sprint (spends stamina) | — |
| `E` | take a shard, light a beacon, enter/leave the buggy | leave the buggy |
| `M` / `Tab` | chart screen: terrain, roads, landmarks, the shard you are looking for | same |
| `Esc` | close the chart | same |
| `R` | reset a stuck morning | same |

The chart screen is the same terrain the world was built from, at 1/8 scale, with the road, the
landmarks and a dashed guidance line to the objective the last shard unlocked. Discovery is worth
counting: every landmark you get close to is ticked on the chart.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json, copies game/ + screenshots/
node serve.ts                                         # http://localhost:8080
```

`main.ts` is Node 22 stdlib only, reads nothing off the machine and writes the same bytes on every
run: the dossier is a pure function of `game/`, `screenshots/` and the vendored
`vendor/makefun-game.ts`.

Screenshots are the game's own frames: `node shoot.mjs` (headless Chrome against a local
`python3 -m http.server` serving `game/`) renders each staged moment named in `shots.json`.

## Structure

```
main.ts                 hand-in: copy game/ + screenshots/, build dossier.json
serve.ts                static file server for local play
vendor/makefun-game.ts  the make.fun library, unchanged
shots.json              the four recorded moments and the query each one loads
shoot.mjs               renders those moments with headless Chrome
game/index.html         the page: one canvas, one module entry
game/src/config.js      title, view, world size, seed, palette, tuning constants
game/src/rng.js         seeded RNG, hashing, clamp/lerp/distance helpers
game/src/input.js       keyboard + pointer state, per-frame press edges
game/src/world.js       ring road, spurs, river, lake, places, beacons, shards, solids
game/src/terrain.js     paints the whole valley once into an offscreen canvas
game/src/props.js       draws roads, trees, boulders, buildings, landmarks, sprites
game/src/camera.js      follow camera with look-ahead and zoom by speed
game/src/player.js      walking, sprint stamina, facing, collision
game/src/vehicle.js     the sand buggy: grip on and off the road, steering, collision
game/src/quest.js       shard pickup, beacon lighting, discovery, objective, toasts
game/src/hud.js         quest card, compass, minimap, prompt, toasts, title card
game/src/mapview.js     the chart screen: painted terrain, roads, pins, legend
game/src/particles.js   fireflies, embers, dust, shard sparks
game/src/audio.js       WebAudio wind, engine and chimes, all synthesised
game/src/demo.js        poses for the four recorded moments
game/src/main.js        boot, frame loop, mode switches, draw order
```

## Licence

MIT — see [LICENSE](LICENSE).
