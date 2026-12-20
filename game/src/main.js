// Saltpost entry point: campaign flow, objective checks, rendering order.
// Fifteen sorties over four island chains. The hangar sits between every
// flight: earn scrip, fit refits, read the logbook, fly the next sortie.
import { clamp } from './config.js';
import { onRunway, runwayById } from './terrain.js';
import {
  stepFlight, ringPassed, ringCentreDistance, createPackage,
  stepPackage, dropScore, cargoWear, approachSlope, predictDropLanding,
} from './flight-model.js';
import { SORTIES, CHAINS, FRONTS, frontEnvironment, windLabel, stepFront } from './sorties.js';
import { REFITS, refitParams, buyRefit } from './refits.js';
import { awardFeats, FEATS } from './feats.js';
import {
  createCampaign, loadCampaign, saveCampaign, completeSortie,
  isUnlocked, nextSortieIndex, seasonSummary,
} from './campaign.js';
import { createRun, spawnPlane, currentStep, stepTarget, distanceTo, objectiveText, markerLabel } from './missions.js';
import { makeCamera, drawWorld, drawObjectiveMarker, drawWeatherOverlay } from './render-world.js';
import { drawPlane } from './render-plane.js';
import { drawCompassStrip, drawFlightData, drawObjective, drawInstrumentPanel, drawToast, drawTitleCard, drawApproachPanel, drawDropSightPanel } from './instruments.js';
import { drawHangar, drawDebrief } from './screens.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = createAudio();

const game = {
  campaign: loadCampaign() || createCampaign(),
  params: null,
  mode: 'title', // title | hangar | flying | paused | debrief | lost
  tab: 'routes',
  selected: 0,
  run: null,
  plane: null,
  pkg: null,
  t: 0, frozen: false,
  toast: '', toastSub: '', toastUntil: 0,
  radio: '',
  clickRects: [],
  debrief: null,
  hangarNote: '',
  prev: { x: 0, y: 0, z: 0 },
  warnedFuel: false,
};
game.params = refitParams(game.campaign.refits);
game.selected = nextSortieIndex(game.campaign);
prepareSortie(game.selected);
game.mode = 'title';
// Title backdrop: the plane already up, ring ahead, instruments lit.
Object.assign(game.plane, {
  x: 110, y: 100, z: -180, heading: -0.49, pitch: 0.1, bank: 0.24,
  speedKt: 97, throttle: 0.68, fuel: 96, airborne: true, propAngle: 0.7,
});
game.radio = SORTIES[0].radio[0];

function toast(text, sub = '', seconds = 3.4) {
  game.toast = text; game.toastSub = sub;
  game.toastUntil = game.t + seconds;
}
function prepareSortie(index) {
  const sortie = SORTIES[index];
  game.params = refitParams(game.campaign.refits);
  game.run = createRun(sortie, game.params);
  game.plane = spawnPlane(sortie, game.params);
  game.plane.fuelCap = game.params.fuelCap;
  game.pkg = null;
  game.warnedFuel = false;
  game.prev = { x: game.plane.x, y: game.plane.y, z: game.plane.z };
}
function startSortie(index) {
  prepareSortie(index);
  game.mode = 'flying';
  const sortie = SORTIES[index];
  game.radio = sortie.radio[0];
  toast(`Sortie ${index + 1}: ${sortie.name}`, sortie.brief, 4.6);
  audio.start();
}
function openHangar(tab = 'routes') {
  game.mode = 'hangar';
  game.tab = tab;
  game.selected = tab === 'refits' ? 0 : nextSortieIndex(game.campaign);
  game.hangarNote = '';
  game.params = refitParams(game.campaign.refits);
}
function checkFeats() {
  const fresh = awardFeats(game.campaign);
  if (fresh.length) {
    toast(`Feat earned: ${fresh[0].name}`, fresh[0].how, 3.6);
    saveCampaign(game.campaign);
  }
  return fresh;
}

function activateSelection() {
  if (game.tab === 'routes') {
    if (!isUnlocked(game.campaign, game.selected)) {
      game.hangarNote = 'Locked. Finish the sortie before it first.';
      return;
    }
    startSortie(game.selected);
  } else if (game.tab === 'refits') {
    const result = buyRefit(game.campaign, REFITS[game.selected]);
    game.hangarNote = result.ok
      ? `${result.reason}. Scrip left ${game.campaign.scrip}.`
      : result.reason;
    game.params = refitParams(game.campaign.refits);
    if (result.ok) { audio.success(); checkFeats(); saveCampaign(game.campaign); }
  }
}

const input = createInput(canvas, {
  onStart() {
    audio.start();
    if (game.mode === 'title') openHangar('routes');
    else if (game.mode === 'debrief') openHangar('routes');
    else if (game.mode === 'lost') openHangar('routes');
  },
  onReset() {
    if (game.frozen) return;
    if (game.mode === 'flying' || game.mode === 'lost' || game.mode === 'paused') {
      startSortie(SORTIES.indexOf(game.run.sortie));
    }
  },
  onPause() {
    if (game.mode === 'flying') { game.mode = 'paused'; toast('Paused', 'Press P to keep flying.', 60); }
    else if (game.mode === 'paused') { game.mode = 'flying'; game.toastUntil = 0; }
  },
  onMute() { toast(audio.toggleMute() ? 'Sound off' : 'Sound on', '', 1.6); },
  onThrottleWheel(delta) {
    if (game.mode === 'flying') game.plane.throttle = clamp(game.plane.throttle + delta, 0, 1);
  },
  onDrop() { actionButton(); },
  onKey(k) {
    if (game.frozen) return true;
    if (game.mode === 'hangar') {
      if (k === '1') { game.tab = 'routes'; game.selected = nextSortieIndex(game.campaign); return true; }
      if (k === '2') { game.tab = 'refits'; game.selected = 0; return true; }
      if (k === '3') { game.tab = 'logbook'; return true; }
      const count = game.tab === 'refits' ? REFITS.length : SORTIES.length;
      const step = game.tab === 'refits' ? 3 : 1;
      if (k === 'arrowdown' || k === 's') { game.selected = Math.min(count - 1, game.selected + step); return true; }
      if (k === 'arrowup' || k === 'w') { game.selected = Math.max(0, game.selected - step); return true; }
      if (game.tab === 'refits' && (k === 'arrowright' || k === 'd')) { game.selected = Math.min(count - 1, game.selected + 1); return true; }
      if (game.tab === 'refits' && (k === 'arrowleft' || k === 'a')) { game.selected = Math.max(0, game.selected - 1); return true; }
      if (k === 'enter' || k === ' ') { activateSelection(); return true; }
      if (k === 'escape') { game.mode = 'title'; return true; }
      return true;
    }
    if (game.mode === 'flying' && k === 'escape') { openHangar('routes'); return true; }
    if (game.mode === 'debrief' && (k === 'enter' || k === ' ' || k === 'escape')) { openHangar('routes'); return true; }
    if (game.mode === 'lost' && k === 'enter') { openHangar('routes'); return true; }
    return false;
  },
  onClick(x, y) {
    if (game.frozen) return;
    const rect = game.clickRects.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (!rect) return;
    audio.start();
    if (rect.action === 'tab') {
      game.tab = ['routes', 'refits', 'logbook'][rect.index];
      game.selected = game.tab === 'refits' ? 0 : nextSortieIndex(game.campaign);
    } else if (rect.action === 'sortie') {
      if (game.selected === rect.index && isUnlocked(game.campaign, rect.index)) startSortie(rect.index);
      else game.selected = rect.index;
    } else if (rect.action === 'refit') {
      if (game.selected === rect.index) activateSelection();
      else game.selected = rect.index;
    } else if (rect.action === 'fly') {
      game.selected = rect.index;
      activateSelection();
    } else if (rect.action === 'hangar') {
      openHangar('routes');
    }
  },
});

// Space does the sortie's hand action: drop the sack or fire the camera.
function actionButton() {
  if (game.mode !== 'flying' || game.frozen) return;
  const step = currentStep(game.run);
  const p = game.plane;
  if (!step) return;
  if (step.kind === 'drop') {
    if (!game.run.sackReady) { toast('Sack already away', 'Watch where it lands.', 2); return; }
    if (!p.airborne) { toast('You are on the ground', 'The sack stays in the plane.', 2.2); return; }
    game.pkg = createPackage(p);
    game.run.sackReady = false;
    audio.drop();
    toast('Mail away', 'Watch where the wind takes it.', 2.6);
  } else if (step.kind === 'photo') {
    const d = distanceTo(p, step.point);
    if (d <= game.params.photoRadius && p.y < 360 && p.airborne) {
      const points = Math.round(120 + Math.max(0, 160 - d * 0.3));
      game.campaign.stats.photos += 1;
      game.run.photosTaken += 1;
      audio.ring();
      completeStep(points, `Photograph taken: ${step.point.name}`, `${d} m out, ${points} points.`);
    } else {
      toast('Too far for a sharp plate', `Get within ${game.params.photoRadius} m, below 360 m.`, 2.4);
    }
  } else {
    toast('Nothing to drop here', step.label, 1.8);
  }
}

function completeStep(points, text, sub) {
  const run = game.run;
  run.precision += points;
  run.stepIndex += 1;
  audio.success();
  const next = currentStep(run);
  if (!next) { finishSortie(text, sub); return; }
  if (next.kind === 'drop') run.sackReady = true;
  const stage = Math.min(1, Math.floor(run.stepIndex / Math.max(1, run.sortie.steps.length - 1)));
  if (stage > run.radioStage) {
    run.radioStage = stage;
    game.radio = run.sortie.radio[1];
  }
  toast(text, `${sub} Next: ${next.label}.`, 4.4);
  checkFeats();
}
function finishSortie(text, sub) {
  const run = game.run;
  run.finished = true;
  const result = completeSortie(game.campaign, run.sortie, {
    elapsed: run.elapsed,
    hullKept: game.plane.hull,
    precision: run.precision,
    cargo: run.cargo,
  });
  game.radio = run.sortie.radio[2];
  const freshFeats = checkFeats();
  saveCampaign(game.campaign);
  game.debrief = {
    ...result,
    sortie: run.sortie,
    elapsed: run.elapsed,
    hullKept: game.plane.hull,
    precision: run.precision,
    cargo: run.cargo,
    freshFeats,
  };
  game.mode = 'debrief';
  toast(text, sub, 3);
}

function updateObjectives(dt, env) {
  const run = game.run, p = game.plane, stats = game.campaign.stats;
  const step = currentStep(run);
  run.elapsed += dt;
  stats.maxAlt = Math.max(stats.maxAlt, Math.round(p.y));
  if (p.justTookOff) { p.justTookOff = false; stats.takeoffs += 1; checkFeats(); }
  if (p.stallRecovered) { p.stallRecovered = false; stats.stallRecoveries += 1; checkFeats(); }
  if (run.sortie.fragile && p.airborne) {
    run.cargo = Math.max(0, run.cargo - cargoWear(p, env, game.params) * dt);
  }
  if (!game.warnedFuel && p.fuel < 18 && p.airborne) {
    game.warnedFuel = true;
    game.radio = 'Tower: fuel is low. Nearest strip, no heroics.';
    toast('Fuel low', 'Land soon or glide.', 2.6);
  }
  if (game.params.radio && env.frontName === 'Squall front' && Math.abs(env.turbulence) > 2.2
      && game.t > run.hintUntil) {
    run.hintUntil = game.t + 9;
    game.radio = 'Tower: gust front passing. Hold her flat.';
  }
  if (!step) return;

  if (step.kind === 'ring' && p.airborne && ringPassed(p, step.ring, game.prev)) {
    const centre = ringCentreDistance(p, step.ring);
    stats.rings += 1;
    if (centre <= 25) stats.ringCentres += 1;
    const points = 150 + Math.max(0, Math.round(100 - centre));
    audio.ring();
    completeStep(points, 'Ring threaded', `${Math.round(centre)} m off centre, ${points} points.`);
    return;
  }
  if (step.kind === 'drop' && game.pkg && game.pkg.landed) {
    const result = dropScore(game.pkg, step.dropTarget);
    stats.drops += 1;
    if (result.bullseye) stats.bullseyes += 1;
    game.pkg = null;
    completeStep(result.points, result.label, `${result.distance} m from the flag, ${result.points} points.`);
    return;
  }
  if (step.kind === 'lowgate' && p.airborne) {
    const d = distanceTo(p, step.target);
    if (d < 115 && p.y <= step.maxAlt) {
      stats.lowGates += 1;
      audio.ring();
      completeStep(180, 'Gate cleared low', `Under the ${step.maxAlt} m ceiling, 180 points.`);
      return;
    }
    if (d < 115 && p.y > step.maxAlt && game.t > run.hintUntil) {
      run.hintUntil = game.t + 4;
      toast('Too high, gate does not count', `Descend below ${step.maxAlt} m and cross again.`, 2.6);
    }
  }
  if (step.kind === 'pickup' && p.airborne) {
    const d = distanceTo(p, step.target);
    if (d < 135 && p.y < 135 && p.speedKt < 84) {
      stats.pickups += 1;
      audio.success();
      completeStep(220, 'Keeper aboard', 'Hook caught. Now get him to Storm Rock.');
      return;
    }
    if (d < 220 && game.t > run.hintUntil) {
      run.hintUntil = game.t + 4;
      toast('Pickup needs low and slow', 'Below 135 m and under 84 kt over the flare.', 2.6);
    }
  }
  if (p.lastLanding && !p.airborne) {
    const landing = p.lastLanding;
    stats.landings += 1;
    if (landing.label === 'Greased it on') stats.greased += 1;
    if (landing.damage > 0) audio.thud();
    if (step.kind === 'land' && p.speedKt < 26 && !p.crashed) {
      const rw = runwayById(step.runway);
      if (onRunway(rw, p.x, p.z, 10)) {
        const front = stepFront(run.sortie, run.stepIndex);
        if (front.id === 'squall') stats.stormLandings += 1;
        if (front.id === 'nightfog') stats.nightLandings += 1;
        if (run.sortie.throttleCap) stats.glideLandings += 1;
        if (p.fuel < 12) stats.fumeLandings += 1;
        if (run.sortie.fragile && run.cargo > 85) stats.fragileIntact += 1;
        const points = Math.max(80, 260 - landing.damage * 3);
        p.lastLanding = null;
        completeStep(points, `${landing.label} at ${rw.name}`, `${points} points.`);
        return;
      }
      toast('Down, but not on the strip', 'Take off again and use the lit runway.', 3);
    } else if (landing.damage > 0) {
      toast(landing.label, 'Hull took the hit. Keep flying or press R.', 2.8);
    }
    p.lastLanding = null;
    checkFeats();
  }
  if (p.crashed && game.mode === 'flying') {
    stats.crashes += 1;
    game.mode = 'lost';
    audio.crash();
    saveCampaign(game.campaign);
    toast('Down in the salt', 'R retries the sortie. Enter opens the hangar.', 8);
  }
  if (p.fuel <= 0 && !p.airborne && p.speedKt < 2 && game.mode === 'flying' && !run.finished) {
    game.mode = 'lost';
    toast('Out of fuel', 'The next boat brings a jerry can. R retries.', 8);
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
if (shotName) applyShot(game, shotName, { prepareSortie, openHangar });

function currentEnv() {
  if (game.mode === 'title' || game.mode === 'hangar') {
    return { ...frontEnvironment(FRONTS.clear, game.t), t: game.t };
  }
  const front = stepFront(game.run.sortie, Math.min(game.run.stepIndex, game.run.sortie.steps.length - 1));
  return { ...frontEnvironment(front, game.t), t: game.t };
}
function chainProgress() {
  const chainId = game.run.sortie.chain;
  return SORTIES.filter((s) => s.chain === chainId).map((s) => ({
    label: s.name,
    done: Boolean(game.campaign.grades[s.id]),
    grade: game.campaign.grades[s.id] ? game.campaign.grades[s.id].grade : '',
    current: s.id === game.run.sortie.id,
  }));
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const w = window.innerWidth, h = window.innerHeight;
  if (!game.frozen && game.mode !== 'paused') {
    game.t += dt;
    if (game.mode === 'flying') {
      const env = currentEnv();
      game.prev = { x: game.plane.x, y: game.plane.y, z: game.plane.z };
      stepFlight(game.plane, input.poll(), dt, env, game.params, game.run.sortie.throttleCap || 1);
      if (game.pkg) stepPackage(game.pkg, dt, env, game.params);
      updateObjectives(dt, env);
      audio.setEngine(game.plane.throttle, game.plane.speedKt);
    }
    if (game.t > game.toastUntil) { game.toast = ''; game.toastSub = ''; }
  }
  const env = currentEnv();
  const step = currentStep(game.run);
  const target = stepTarget(step);
  const cam = makeCamera(game.plane, w, h);
  // Approach aids from the same geometry the objectives judge: PAPI
  // slope on landing steps, predicted sack landing on drop steps.
  let approach = null;
  if (step && step.kind === 'land' && game.plane.airborne) {
    const slope = approachSlope(game.plane, runwayById(step.runway));
    if (slope.distanceM > -60 && slope.distanceM < 2400 && Math.abs(slope.acrossM) < 850) {
      approach = slope;
    }
  }
  const dropSight = step && step.kind === 'drop' && game.run.sackReady && game.plane.airborne
    ? predictDropLanding(game.plane, env, game.params)
    : null;
  drawWorld(ctx, cam, {
    env, t: game.t, plane: game.plane, pkg: game.pkg, step, dropSight,
    activeRunway: step && step.kind === 'land' ? step.runway : null,
    lampRange: game.params.lampRange,
  });
  drawWeatherOverlay(ctx, cam, env, game.params.fogScale);
  if (game.mode === 'hangar') {
    drawHangar(ctx, w, h, game);
  } else {
    drawPlane(ctx, { w, h, plane: game.plane, t: game.t, frozen: game.frozen });
    if (game.mode === 'flying' || game.mode === 'title') {
      drawObjectiveMarker(ctx, cam, target, markerLabel(step));
    }
    const chain = CHAINS.find((c) => c.id === game.run.sortie.chain);
    drawObjective(ctx, {
      chainName: chain.name,
      sortieNumber: SORTIES.indexOf(game.run.sortie) + 1,
      sortieTotal: SORTIES.length,
      sortieName: game.run.sortie.name,
      objectiveText: objectiveText(game.run),
      distance: distanceTo(game.plane, target),
      windLabel: windLabel(env),
      frontName: env.frontName,
      scrip: game.campaign.scrip,
      radio: game.radio,
      cargo: game.run.sortie.fragile ? game.run.cargo : null,
      chainProgress: chainProgress(),
      exactRange: game.params.radio,
    });
    drawCompassStrip(ctx, w, game.plane.heading);
    drawFlightData(ctx, w, game.plane);
    if (approach) drawApproachPanel(ctx, w, approach);
    if (dropSight) drawDropSightPanel(ctx, w, dropSight, step.dropTarget);
    drawToast(ctx, w, game.toast, game.toastSub);
    drawInstrumentPanel(ctx, w, h, game.plane);
    if (game.mode === 'title') drawTitleCard(ctx, w, h, 'title');
    if (game.mode === 'lost') {
      const s = seasonSummary(game.campaign);
      drawTitleCard(ctx, w, h, 'lost', `Season ${s.done}/${s.of} flown, score ${s.totalScore}, feats ${s.feats}/${FEATS.length}`);
    }
    if (game.mode === 'debrief') drawDebrief(ctx, w, h, game);
  }
  if (game.frozen) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
