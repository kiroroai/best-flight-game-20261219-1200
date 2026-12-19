// Sortie runtime: the live state of one flight, from spawn to debrief.
// Objective checks themselves live in main.js next to the events they
// read; this file owns the run record and target geometry.
import { runwayById } from './terrain.js';
import { createPlane } from './flight-model.js';

export function createRun(sortie, params) {
  return {
    sortie,
    stepIndex: 0,
    elapsed: 0,
    precision: 0,
    cargo: 100,
    sackReady: sortie.steps.some((s) => s.kind === 'drop'),
    photosTaken: 0,
    radioStage: 0,
    hintUntil: 0,
    finished: false,
    hullStart: 100,
    fuelStart: Math.min(params.fuelCap, sortie.fuel),
  };
}
export function spawnPlane(sortie, params) {
  const plane = createPlane();
  plane.fuel = Math.min(params.fuelCap, sortie.fuel + Math.max(0, params.fuelCap - 100));
  plane.hull = 100;
  const start = sortie.start;
  if (start.runway) {
    const rw = runwayById(start.runway);
    const back = rw.length / 2 - 45;
    plane.x = rw.x - Math.sin(rw.heading) * back;
    plane.z = rw.z - Math.cos(rw.heading) * back;
    plane.y = rw.elev + 3;
    plane.heading = rw.heading;
    plane.airborne = false;
  } else {
    Object.assign(plane, {
      x: start.x, y: start.y, z: start.z, heading: start.heading,
      speedKt: start.speedKt, throttle: start.throttle,
      pitch: 0.04, bank: 0, vy: 0, airborne: true, groundRoll: false,
    });
  }
  return plane;
}
export function currentStep(run) {
  return run.sortie.steps[run.stepIndex] || null;
}
export function stepTarget(step) {
  if (!step) return null;
  if (step.kind === 'land') {
    const rw = runwayById(step.runway);
    return { x: rw.x, y: rw.elev, z: rw.z };
  }
  return step.target;
}
export function distanceTo(plane, target) {
  if (!target) return 0;
  return Math.round(Math.hypot(plane.x - target.x, plane.z - target.z));
}
export function objectiveText(run) {
  const step = currentStep(run);
  if (!step) return 'Sortie complete';
  const total = run.sortie.steps.length;
  return total > 1 ? `${step.label}  (${run.stepIndex + 1}/${total})` : step.label;
}
export function markerLabel(step) {
  return step ? step.marker : '';
}
