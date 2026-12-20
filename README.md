# Saltpost: 15 sorties, 4 island chains, 3 storm fronts, 12 refits, 24 feats

[![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/kiroroai/best-flight-game-20261219-1200/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/kiroroai/best-flight-game-20261219-1200/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

A mail season over salt islands, built for the [make.fun best flight game bounty](https://make.fun/c/best-flight-game-20261219-1200).

You fly a small high wing mail plane through a full season: 15 sorties over 4 island chains (Dawn Post, West Pans, East Chain, North Chain). Thread gold rings, drop mail sacks on flags, clear low gates under a ceiling, carry fragile brine jars, land by lamplight in night fog, photograph the pans, survey Ember Pan and post its mail in one circuit, pick up a lighthouse keeper low and slow, glide in on a dead engine, ride the PAPI glidepath lights into North Salt, run fragile jars through squall gates to Far Pan, then fly home through all 3 storm fronts (tradewind, squall, night fog). Each front changes wind, gusts, rain, fog and darkness in the flight model. Every sortie is graded S to C on time against par, hull kept, and precision, and pays scrip to spend on 12 hangar refits that change real flight numbers: engine, tank, hull, propeller, flaps, wing, radio, lamps, tundra tyres, cargo nets, parachute, camera lens. The logbook tracks grades and 24 feats earned from real flying. Fuel burns with throttle, slow and nose high stalls, and hard arrivals bend the hull. Progress saves in the browser.

## Play

Serve the `game/` folder with any static server and open `index.html`. No build step, no network requests, no libraries. Sound is synthesised with WebAudio.

Controls:

- Enter: hangar, then fly the selected sortie
- W A S D or arrow keys: pitch and roll (arrows also choose in the hangar)
- Shift / Ctrl: throttle up and down (mouse wheel works too)
- Drag the mouse: gentle steering, click rows and buttons in the hangar
- Space: drop the mail sack, or fire the camera on photo sorties
- 1 / 2 / 3 in the hangar: routes, refit bench, logbook
- Esc: back to the hangar, R: retry sortie, P: pause, M: mute

## Layout

- `game/src/sorties.js`: 15 sorties, 4 chains, 3 weather fronts, front environment
- `game/src/refits.js`: 12 refits and the flight parameters they change
- `game/src/feats.js`: 24 logbook feats checked against gameplay counters
- `game/src/campaign.js`: scrip, grades, unlocks, season save
- `game/src/screens.js`: hangar route map, refit bench, logbook, debrief
- `game/src/terrain.js`: 15 islands, 8 runways, rings, drop flags, photo points
- `game/src/flight-model.js`: throttle, stall, fuel, damage, cargo wear, landing judgement, PAPI approach slope, drop sight prediction
- `game/src/missions.js`: sortie runtime, spawn, objective geometry
- `game/src/render-world.js`: pseudo 3D projection, sea, terraces, rings, gates, PAPI threshold lights, drop sight reticle, weather
- `game/src/render-plane.js`: the mail plane in chase view
- `game/src/instruments.js`: HUD, compass strip, radio strip, gauges, throttle lever, PAPI and drop sight panels
- `game/src/input.js`, `game/src/audio.js`, `game/src/shots.js`: input, sound, screenshot poses
- `main.ts`: copies `game/` and `screenshots/` to the output and writes the dossier

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. See `LICENSE`.
