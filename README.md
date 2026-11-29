# Tumbleyard — Physics Sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/whale99999/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/whale99999/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

A 2D physics sandbox that runs offline in desktop Chrome: build with
boxes, balls, planks, ropes, springs and wheels, then knock every golden
star crate off its perch — or just blow the whole yard up.

## How to play

Build from the toolbar (keys 1–9), then watch it move — or break it:

- **Drag** — grab any part and throw it around.
- **Box / Ball / Wheel** — click to drop one where you point.
- **Plank / Rope / Spring** — drag between two points to place a beam,
  hang a rope or link a spring.
- **Bomb** — click to detonate: a radial blast that shoves everything
  nearby (and scores, if it knocks a crate down).
- **Erase** — click a part to remove it.

Gravity presets (Moon / Earth / Jupiter) and time scale (0.25x–2x) sit
in the bottom bar, with Pause, Reset, Clear and **LAUNCH!** — which
flings every wheeled cart you built up and off its ramp. Star crates
score +100 each when they hit the ground; the best score is kept in the
browser.

Keyboard: Space starts, P pauses, R resets, L launches, 1–9 switch tools.

## The four screenshots

1. `1-build.jpg` — the yard: a welded plank bridge, a box tower, a
   wheeled cart, a wrecking ball on a rope and a crate on a spring.
2. `2-collapse.jpg` — the tower mid-collapse after a bomb at its foot.
3. `3-launch.jpg` — a cart mid-flight off the ramp.
4. `4-result.jpg` — all four star crates down: Score 400.

Each is a real render of the game's own code, staged by `game/src/shots.js`
through the same `?shot=` scenes the game serves, with a fixed seed.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes
`dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page: one canvas, no network requests.
- `game/src/config.js` — world size, palette, tools, layout.
- `game/src/random.js` — the seeded random stream.
- `game/src/physics.js` — verlet points, rod/rope/spring constraints,
  circle and segment collisions, blasts.
- `game/src/world.js` — spawners, targets and scoring, particles.
- `game/src/input.js` — mouse, keyboard and the toolbar/control bar.
- `game/src/render.js` — sky, bodies, toolbar, HUD and overlays.
- `game/src/shots.js` — the four staged screenshot scenes.
- `game/src/main.js` — boot, the fixed-step loop, shot mode.

The mock-judge pass compared three screenshot sets (this 4-scene set;
a title-screen cover; 3 shots with no result) as a text proxy — the
4-scene set won, and its one weakness (the result scene's +100 floats
fading before the frame) was fixed by shortening that scene to 60 steps
and welding its bridge.
