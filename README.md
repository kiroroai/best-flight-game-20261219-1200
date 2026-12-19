# Saltpost

[![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/kiroroai/best-flight-game-20261219-1200/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/kiroroai/best-flight-game-20261219-1200/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

A dawn mail run over salt islands, built for the [make.fun best flight game bounty](https://make.fun/c/best-flight-game-20261219-1200).

You fly a small high wing mail plane at first light. Thread three gold rings, drop the mail sack on the harbour flag in a crosswind, land on a short strip in a storm before the fuel runs dry, then bring her home. Fuel burns with throttle, slow and nose high stalls, and hard arrivals bend the hull.

## Play

Serve the `game/` folder with any static server and open `index.html`. No build step, no network requests, no libraries. Sound is synthesised with WebAudio.

Controls:

- W A S D or arrow keys: pitch and roll
- Shift / Ctrl: throttle up and down (mouse wheel works too)
- Drag the mouse: gentle steering
- Space: drop the mail sack
- R: restart the run, P: pause, M: mute

## Layout

- `game/src/config.js`: dawn palette and shared constants
- `game/src/terrain.js`: islands, runways, rings, ground height
- `game/src/flight-model.js`: throttle, stall, fuel, damage, landing judgement
- `game/src/missions.js`: the four legs of the mail run
- `game/src/render-world.js`: pseudo 3D projection, sea, terraces, rings
- `game/src/render-plane.js`: the mail plane in chase view
- `game/src/instruments.js`: HUD, compass strip, gauges, throttle lever
- `game/src/input.js`, `game/src/audio.js`, `game/src/shots.js`: input, sound, screenshot poses
- `main.ts`: copies `game/` and `screenshots/` to the output and writes the dossier

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. See `LICENSE`.
