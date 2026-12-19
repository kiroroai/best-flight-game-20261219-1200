// Deterministic screenshot poses: ?shot=cover|drop|storm|land&seed=1
// Each pose sets the plane, mission and HUD, then freezes on a good frame.
export function applyShot(game, name) {
  const p = game.plane, s = game.missions;
  game.mode = 'flying';
  game.frozen = true;
  game.pkg = null;
  game.toast = ''; game.toastSub = '';
  if (name === 'cover') {
    // Banking right toward ring 1: the hoop sits whole above the lowered
    // right wing, with the home runway running away below it.
    Object.assign(p, { x: 110, y: 100, z: -180, heading: -0.49, pitch: 0.1, bank: 0.24,
      speedKt: 97, throttle: 0.68, fuel: 96, hull: 100, vy: 2.4, airborne: true, propAngle: 0.7 });
    Object.assign(s, { index: 0, ringsDone: 0, score: 0 });
    game.t = 3.2;
  } else if (name === 'drop') {
    Object.assign(p, { x: 700, y: 196, z: 1620, heading: 0.62, pitch: 0.02, bank: 0.22,
      speedKt: 88, throttle: 0.55, fuel: 64, hull: 96, vy: -0.6, airborne: true, propAngle: 1.9 });
    Object.assign(s, { index: 1, ringsDone: 3, score: 450 });
    game.pkg = { x: 890, y: 150, z: 1770, vx: 12, vy: -8, vz: 16, landed: false };
    game.toast = 'Mail away';
    game.toastSub = 'Crosswind pushes the sack east. Lead the flag.';
    game.t = 7.4;
  } else if (name === 'storm') {
    Object.assign(p, { x: -1120, y: 138, z: 2400, heading: 0.44, pitch: 0.05, bank: -0.3,
      speedKt: 82, throttle: 0.48, fuel: 17, hull: 88, vy: -1.8, airborne: true, propAngle: 2.8 });
    Object.assign(s, { index: 2, ringsDone: 3, dropDone: true, score: 750 });
    game.toast = 'Storm Rock strip ahead';
    game.toastSub = 'Fuel is low. One clean approach.';
    game.t = 11.1;
  } else if (name === 'land') {
    Object.assign(p, { x: 26, y: 74, z: -620, heading: -0.03, pitch: 0.16, bank: 0.05,
      speedKt: 67, throttle: 0.3, fuel: 31, hull: 92, vy: -1.4, airborne: true, propAngle: 0.4 });
    Object.assign(s, { index: 3, ringsDone: 3, dropDone: true, stormDone: true, score: 1050 });
    game.toast = 'Final approach, home runway';
    game.toastSub = 'Gear down. Flare over the threshold.';
    game.t = 5.6;
  } else {
    return false;
  }
  return true;
}
