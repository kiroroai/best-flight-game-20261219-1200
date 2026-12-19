// Saltpost entry point: game loop, mission progression, rendering order.
import { clamp } from './config.js';
import { RINGS, DROP_TARGET, RUNWAYS, onRunway } from './terrain.js';
import { createPlane, stepFlight, ringPassed, createPackage, stepPackage, dropScore } from './flight-model.js';
import { MISSIONS, createMissionState, currentObjective, distanceTo } from './missions.js';
import { makeCamera, drawWorld, drawObjectiveMarker, drawRain } from './render-world.js';
import { drawPlane } from './render-plane.js';
import { drawCompassStrip, drawFlightData, drawObjective, drawInstrumentPanel, drawToast, drawTitleCard } from './instruments.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = createAudio();

const game = {
  plane: createPlane(),
  missions: createMissionState(),
  mode: 'title', // title | flying | paused | won | lost
  t: 0, frozen: false, pkg: null, sackReady: true,
  toast: '', toastSub: '', toastUntil: 0,
  prev: { x: 0, y: 0, z: 0 },
};
game.prev = { ...game.plane };

function toast(text, sub = '', seconds = 3.4) {
  game.toast = text; game.toastSub = sub;
  game.toastUntil = game.t + seconds;
}
function resetRun() {
  game.plane = createPlane();
  game.missions = createMissionState();
  game.pkg = null; game.sackReady = true;
  game.mode = 'flying';
  toast('Mission 1: Dawn rings', 'Shift for throttle, pull up past 60 kt.', 4.2);
}
function windLabel(mission) {
  const speed = Math.round(Math.hypot(mission.windX, mission.windZ) * 1.94);
  const dir = Math.abs(mission.windX) > Math.abs(mission.windZ)
    ? (mission.windX > 0 ? 'from west' : 'from east')
    : (mission.windZ > 0 ? 'from south' : 'from north');
  return `${speed} kt ${dir}`;
}

const input = createInput(canvas, {
  onStart() {
    audio.start();
    if (game.mode === 'title') {
      game.mode = 'flying';
      toast('Mission 1: Dawn rings', 'Shift for throttle, pull up past 60 kt.', 4.2);
    }
  },
  onReset() { if (!game.frozen) resetRun(); },
  onPause() {
    if (game.mode === 'flying') { game.mode = 'paused'; toast('Paused', 'Press P to keep flying.', 60); }
    else if (game.mode === 'paused') { game.mode = 'flying'; game.toastUntil = 0; }
  },
  onMute() { toast(audio.toggleMute() ? 'Sound off' : 'Sound on', '', 1.6); },
  onThrottleWheel(delta) { game.plane.throttle = clamp(game.plane.throttle + delta, 0, 1); },
  onDrop() {
    const m = MISSIONS[game.missions.index];
    if (game.mode !== 'flying' || !m || m.id !== 'drop' || !game.sackReady) return;
    if (!game.plane.airborne) { toast('You are on the ground', 'The sack stays in the plane.', 2.2); return; }
    game.pkg = createPackage(game.plane);
    game.sackReady = false;
    audio.drop();
    toast('Mail away', 'Watch where the crosswind takes it.', 2.6);
  },
});

function advanceMission(points, text, sub) {
  game.missions.score += points;
  game.missions.index += 1;
  audio.success();
  if (game.missions.index >= MISSIONS.length) {
    game.missions.finished = true;
    game.mode = 'won';
    toast('Mail run complete', `Final score ${game.missions.score}.`, 8);
  } else {
    const next = MISSIONS[game.missions.index];
    toast(text, `${sub} Next: ${next.brief}`, 5);
    if (next.id === 'drop') game.sackReady = true;
  }
}

function updateMissions() {
  const s = game.missions, p = game.plane;
  const mission = MISSIONS[s.index];
  if (!mission) return;
  if (mission.id === 'rings') {
    const ring = RINGS[s.ringsDone];
    if (ring && p.airborne && ringPassed(p, ring, game.prev)) {
      s.ringsDone += 1;
      s.score += 150;
      audio.ring();
      if (s.ringsDone >= 3) advanceMission(0, 'All three rings threaded', 'The harbour is waiting.');
      else toast(`Ring ${s.ringsDone} of 3`, 'Gold ring ahead. Keep the speed up.', 2.6);
    }
  }
  if (mission.id === 'drop' && game.pkg && game.pkg.landed && !s.dropDone) {
    const result = dropScore(game.pkg, DROP_TARGET);
    s.dropDone = true;
    advanceMission(result.points, result.label, `${result.distance} m from the flag, ${result.points} points.`);
  }
  if ((mission.id === 'storm' || mission.id === 'home') && p.lastLanding && !p.airborne && p.speedKt < 26) {
    const rw = mission.id === 'storm' ? RUNWAYS[1] : RUNWAYS[0];
    if (onRunway(rw, p.x, p.z, 10) && !p.crashed) {
      if (mission.id === 'storm') s.stormDone = true; else s.homeDone = true;
      const points = Math.max(80, 260 - p.lastLanding.damage * 3);
      p.lastLanding = null;
      advanceMission(points, `${p.lastLandingLabel || 'Down safe'} at ${rw.name}`, `${points} points.`);
    }
  }
  if (p.lastLanding && !p.airborne) {
    p.lastLandingLabel = p.lastLanding.label;
    if (p.lastLanding.damage > 0) audio.thud();
    if (mission.id !== 'storm' && mission.id !== 'home') p.lastLanding = null;
  }
  if (p.crashed && game.mode === 'flying') {
    game.mode = 'lost';
    audio.crash();
    toast('Down in the salt', 'Press R to fly the run again.', 8);
  }
  if (p.fuel <= 0 && !p.airborne && p.speedKt < 2 && game.mode === 'flying' && !s.finished) {
    game.mode = 'lost';
    toast('Out of fuel', 'The next boat brings a jerry can. Press R.', 8);
  }
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName && applyShot(game, shotName)) {
  // Frozen pose for screenshots: render once, then signal readiness.
} else if (shotName) {
  game.mode = 'title';
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const w = window.innerWidth, h = window.innerHeight;
  if (!game.frozen && game.mode !== 'paused') {
    game.t += dt;
    if (game.mode === 'flying') {
      const mission = MISSIONS[game.missions.index] || MISSIONS[3];
      game.prev = { x: game.plane.x, y: game.plane.y, z: game.plane.z };
      stepFlight(game.plane, input.poll(), dt, mission);
      if (game.pkg) stepPackage(game.pkg, dt, mission);
      updateMissions();
      audio.setEngine(game.plane.throttle, game.plane.speedKt);
    }
    if (game.t > game.toastUntil) { game.toast = ''; game.toastSub = ''; }
  }
  const mission = MISSIONS[Math.min(game.missions.index, MISSIONS.length - 1)];
  const objective = currentObjective(game.missions, game.plane);
  const cam = makeCamera(game.plane, w, h);
  drawWorld(ctx, cam, {
    storm: mission.storm, t: game.t, plane: game.plane, pkg: game.pkg,
    ringsDone: game.missions.ringsDone, missionIndex: game.missions.index,
    showTarget: mission.id === 'drop',
    activeRunway: mission.id === 'storm' ? 'storm' : mission.id === 'home' ? 'home' : null,
  });
  if (mission.storm) drawRain(ctx, cam, game.t, 4242);
  drawObjectiveMarker(ctx, cam, objective.target,
    objective.kind === 'ring' ? 'RING' : objective.kind === 'drop' ? 'POST FLAG' : 'LAND HERE');
  drawPlane(ctx, { w, h, plane: game.plane, t: game.t, frozen: game.frozen });
  drawObjective(ctx, {
    mission, objective, distance: distanceTo(game.plane, objective.target),
    state: game.missions, windLabel: windLabel(mission),
  });
  drawCompassStrip(ctx, w, game.plane.heading);
  drawFlightData(ctx, w, game.plane);
  drawToast(ctx, w, game.toast, game.toastSub);
  drawInstrumentPanel(ctx, w, h, game.plane);
  if (game.mode === 'title') drawTitleCard(ctx, w, h, 'title');
  if (game.mode === 'won') drawTitleCard(ctx, w, h, 'won');
  if (game.mode === 'lost') drawTitleCard(ctx, w, h, 'lost');
  if (game.frozen) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
