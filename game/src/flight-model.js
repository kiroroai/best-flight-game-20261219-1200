// Flight model: throttle, speed, stall, fuel, damage, landing judgement.
// Pure functions of state so the same code can be exercised outside the
// page. Refit params come from refits.js and change real numbers here:
// top speed, stall speed, tank, climb, roll, and damage taken.
import { WORLD, clamp, wrapAngle } from './config.js';
import { groundHeightAt, onRunway, RUNWAYS } from './terrain.js';
import { baseParams } from './refits.js';

export function createPlane() {
  return {
    x: 0, y: 23, z: -235, heading: 0, pitch: 0, bank: 0,
    speedKt: 0, throttle: 0, fuel: 100, hull: 100,
    vy: 0, airborne: false, stalled: false, crashed: false,
    propAngle: 0, groundRoll: true,
  };
}

// input: { pitch: -1..1 (1 nose up), roll: -1..1, throttleDelta: per second }
// env: { windX, windZ, turbulence } from the weather front.
// params: refit numbers. throttleCap caps power on the glide sortie.
export function stepFlight(p, input, dt, env = { windX: 0, windZ: 0 }, params = baseParams(), throttleCap = 1) {
  if (p.crashed) return p;
  p.throttle = clamp(p.throttle + (input.throttleDelta || 0) * dt, 0, throttleCap);
  if (p.fuel <= 0) p.throttle = 0;
  p.fuel = Math.max(0, p.fuel - dt * (0.08 + p.throttle * 0.5) * params.fuelBurn);

  const targetSpeed = p.throttle * params.maxSpeedKt - Math.sin(p.pitch) * 38;
  const accel = (p.airborne ? 0.55 : 0.85) * params.accelScale;
  p.speedKt += (targetSpeed - p.speedKt) * Math.min(1, accel * dt);
  if (!p.airborne && p.throttle < 0.05) p.speedKt = Math.max(0, p.speedKt - 22 * dt);

  const wasStalled = p.stalled;
  p.stalled = p.airborne && p.speedKt < params.stallSpeedKt;
  if (wasStalled && !p.stalled && p.airborne) p.stallRecovered = true;
  const authority = clamp(p.speedKt / 80, 0.25, 1);
  p.bank += ((input.roll || 0) * 0.85 * params.rollScale - p.bank) * Math.min(1, 3.2 * dt);
  p.bank = clamp(p.bank, -1.05, 1.05);
  const pitchTarget = (input.pitch || 0) * 0.42 - (p.stalled ? 0.34 : 0);
  p.pitch += (pitchTarget - p.pitch) * Math.min(1, 2.6 * dt);

  if (p.airborne) {
    p.heading = wrapAngle(p.heading + Math.sin(p.bank) * 0.62 * authority * dt);
  } else if (p.speedKt > 4) {
    p.heading = wrapAngle(p.heading + (input.roll || 0) * 0.35 * dt);
  }

  const speedMs = p.speedKt * 0.514;
  const lift = clamp((p.speedKt - 30) / 46, 0, 1.25);
  let climb = Math.sin(p.pitch) * speedMs * 0.92 * lift * params.climbScale;
  if (p.stalled) climb = Math.min(climb, -7.5);
  if (!p.airborne) climb = p.speedKt > 56 && p.pitch > 0.05 ? 3.4 : 0;
  p.vy += (climb - p.vy) * Math.min(1, 2.2 * dt);

  p.x += (Math.sin(p.heading) * speedMs + (env.windX || 0)) * dt;
  p.z += (Math.cos(p.heading) * speedMs + (env.windZ || 0)) * dt;
  p.y += (p.vy + (p.airborne ? (env.turbulence || 0) : 0)) * dt;
  p.propAngle += dt * (4 + p.throttle * 46);

  const ground = groundHeightAt(p.x, p.z);
  const floorY = ground + 3;
  if (p.y <= floorY) {
    const impact = -p.vy;
    const onStrip = RUNWAYS.some((rw) => onRunway(rw, p.x, p.z, 4));
    if (p.airborne && impact > 0.5) {
      const verdict = judgeLanding({ sinkMs: impact, speedKt: p.speedKt, bank: p.bank, onStrip, ground }, params);
      p.hull = Math.max(0, p.hull - verdict.damage);
      p.lastLanding = verdict;
      if (verdict.crash || p.hull <= 0) { p.crashed = true; p.hull = Math.min(p.hull, 12); }
    }
    p.y = floorY;
    if (p.vy < 0) p.vy = 0;
    p.airborne = false;
    p.groundRoll = true;
    if (!onStrip && ground <= 4 && p.speedKt > 30) p.hull = Math.max(0, p.hull - 18 * dt * params.damageScale);
  } else if (p.y > floorY + 1.5) {
    if (!p.airborne && p.speedKt > 50) p.justTookOff = true;
    p.airborne = true;
    p.groundRoll = false;
  }
  if (p.hull <= 0) p.crashed = true;
  return p;
}

export function judgeLanding({ sinkMs, speedKt, bank, onStrip, ground }, params = baseParams()) {
  let damage = 0, label = 'Smooth touchdown';
  if (!onStrip) {
    damage += (ground <= 4 ? 55 : 30) * params.roughScale;
    label = ground <= 4 ? 'Ditched in the sea' : 'Rough field landing';
  }
  if (sinkMs > 4.5) { damage += (sinkMs - 4.5) * 14; label = 'Hard arrival'; }
  if (Math.abs(bank) > 0.38) { damage += 16; label = 'Wing struck the ground'; }
  if (speedKt > 112) { damage += 12; label = 'Too fast on touchdown'; }
  damage = Math.round(damage * params.damageScale);
  if (damage === 0 && sinkMs < 1.6) label = 'Greased it on';
  return { damage, label, crash: damage >= 60, sinkMs };
}

export function ringPassed(plane, ring, prev) {
  // Passed when the segment prev to plane crosses near the ring centre.
  const dNow = Math.hypot(plane.x - ring.x, plane.y - ring.y, plane.z - ring.z);
  const dPrev = Math.hypot(prev.x - ring.x, prev.y - ring.y, prev.z - ring.z);
  return dNow < ring.r && dPrev >= dNow - 4;
}
export function ringCentreDistance(plane, ring) {
  return Math.hypot(plane.x - ring.x, plane.y - ring.y, plane.z - ring.z);
}

export function createPackage(plane) {
  return {
    x: plane.x, y: plane.y - 3, z: plane.z,
    vx: Math.sin(plane.heading) * plane.speedKt * 0.514,
    vy: -1, vz: Math.cos(plane.heading) * plane.speedKt * 0.514,
    landed: false, score: 0,
  };
}
export function stepPackage(pkg, dt, env, params = baseParams()) {
  if (pkg.landed) return pkg;
  pkg.vy -= WORLD.gravity * 0.62 * dt; // small parachute on the mail sack
  const drift = 1.6 * params.dropDrift;
  pkg.vx += (env.windX * drift - pkg.vx) * 0.35 * dt;
  pkg.vz += (env.windZ * drift - pkg.vz) * 0.35 * dt;
  pkg.x += pkg.vx * dt; pkg.y += pkg.vy * dt; pkg.z += pkg.vz * dt;
  const ground = groundHeightAt(pkg.x, pkg.z);
  if (pkg.y <= ground + 1) { pkg.y = ground + 1; pkg.landed = true; }
  return pkg;
}
export function dropScore(pkg, target) {
  const d = Math.hypot(pkg.x - target.x, pkg.z - target.z);
  if (d <= target.r * 0.35) return { points: 300, label: 'Right on the flag', distance: Math.round(d), bullseye: true };
  if (d <= target.r) return { points: 180, label: 'Inside the target circle', distance: Math.round(d) };
  if (d <= target.r * 2) return { points: 60, label: 'Close. The harbour kids will fetch it', distance: Math.round(d) };
  return { points: 0, label: 'Missed the island post', distance: Math.round(d) };
}
// Fragile cargo wear per second: hard banks, stalls and squall shake
// break brine jars. Cargo nets halve it through params.cargoScale.
export function cargoWear(plane, env, params = baseParams()) {
  let wear = 0;
  if (Math.abs(plane.bank) > 0.55) wear += (Math.abs(plane.bank) - 0.55) * 26;
  if (plane.stalled) wear += 7;
  if (Math.abs(env.turbulence || 0) > 1.6) wear += 3.5;
  if (plane.vy < -8) wear += 4;
  return wear * params.cargoScale;
}
