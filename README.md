# Lumen Drift — a cartographer's survey

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/bilowoabill-spec/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/bilowoabill-spec/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

The Hollow Reach went dark a generation ago. You are the cartographer sent to chart it again:
pilot the survey ship **SV Vigil** out of Port Sable, find what is still out there, log it, and
relight the **First Beacon** at the rim before the storm closes the dark for good.

A complete space exploration game in plain canvas JavaScript — no library, no build step, no
network. Open `game/index.html` in desktop Chrome, or serve the folder with `node serve.ts`.

## The expedition

- **28 sites** scattered across a 9000×6000 chart: ocean, desert, ice, jungle, volcanic,
  crystal and storm worlds, ringed gas giants, fuel caches, derelict ships, anomalies,
  way-beacons, the star Cinder — and the First Beacon, sealed until you survey **8 sites**
  to triangulate it.
- **Thrust and drift.** The ship has real momentum: burn, coast, brake, slingshot through
  gravity wells. Boost is fast and thirsty. Every route is a fuel decision.
- **Discoveries change the next move.** Caches and gas giants refuel you, derelicts patch
  your hull, way-beacons reveal the chart around them, anomalies name a far signal. The
  richer, stranger sites lie further east — if your tanks and the storm clock allow.
- **A survey log** that fills with what you found, in the log's own words; a star chart
  (M) that grows as your sensors name what they touch; bare `?` signals at the edge of range.
- **Ten minutes** before the storm arrives. Win by relighting the First Beacon; lose to a
  broken hull, an empty tank in the black, or the storm itself. Score rewards the far
  sites and whatever fuel, hull and time you bring home.

## Controls

| Input | Action |
|---|---|
| W / ↑ | thrust |
| A D / ← → | turn |
| S / ↓ | brake |
| Shift | boost (thirsty) |
| E / Space (hold) | scan a site — slow down first |
| Mouse hold | fly toward the cursor |
| Click a site | plot a route to it |
| Wheel | zoom |
| M / Tab | star chart |
| L | survey log |
| P / Esc | pause |
| N | mute |

All art is procedural canvas drawing and all sound is synthesized WebAudio — the game loads
nothing but its own files.

## Source layout

One clear job per file under `game/src/`:

- `config.js` — every tuning number, the palette, the view.
- `random.js` — the seeded random generator a whole Reach is dealt from.
- `sites.js` — site kinds, names, findings, and the layout of the Hollow Reach.
- `world.js` — the simulation: physics, scanning, rewards, win and lose.
- `input.js` — keyboard and mouse, as intentions the world consumes.
- `backdrop.js` — the nebula and parallax starfield, pre-rendered once.
- `planets.js` — painting worlds, stations, wrecks, anomalies and the ship.
- `hud.js` — gauges, objective, survey log, minimap, star chart, screens.
- `render.js` — the camera and drawing the world in depth order.
- `audio.js` — synthesized engine, scan, discovery and ambience.
- `shots.js` — an autopilot that flies real expeditions to stage the screenshots.
- `main.js` — boot, the frame loop, and wiring screens to input and sound.

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library.
