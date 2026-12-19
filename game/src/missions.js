// The dawn mail run: four legs with different goals, wind and weather.
import { RINGS, DROP_TARGET, RUNWAYS } from './terrain.js';

export const MISSIONS = [
  {
    id: 'rings', title: 'Mission 1: Dawn rings',
    brief: 'Take off north and thread the three gold rings.',
    windX: 1.2, windZ: 0, storm: false,
  },
  {
    id: 'drop', title: 'Mission 2: Harbour drop',
    brief: 'Drop the mail sack on the flag at Drop Isle. Mind the crosswind.',
    windX: 6.5, windZ: -1.5, storm: false,
  },
  {
    id: 'storm', title: 'Mission 3: Storm Rock rescue',
    brief: 'Land on the short strip at Storm Rock before the fuel runs dry.',
    windX: -8, windZ: 3, storm: true,
  },
  {
    id: 'home', title: 'Mission 4: Bring her home',
    brief: 'Fly back south and land on the home runway.',
    windX: 2.5, windZ: 1, storm: false,
  },
];

export function createMissionState() {
  return { index: 0, ringsDone: 0, dropDone: false, stormDone: false, homeDone: false, score: 0, finished: false };
}
export function currentObjective(state, plane) {
  const m = MISSIONS[state.index];
  if (!m) return { text: 'Mail run complete', target: null };
  if (m.id === 'rings') {
    const ring = RINGS[state.ringsDone];
    return { text: `Thread ring ${state.ringsDone + 1} of 3`, target: ring, kind: 'ring' };
  }
  if (m.id === 'drop') return { text: 'Drop the sack on the flag (Space)', target: { ...DROP_TARGET, y: 60 }, kind: 'drop' };
  if (m.id === 'storm') {
    const rw = RUNWAYS[1];
    return { text: 'Land on the Storm Rock strip', target: { x: rw.x, y: rw.elev, z: rw.z }, kind: 'land' };
  }
  const rw = RUNWAYS[0];
  return { text: 'Land on the home runway', target: { x: rw.x, y: rw.elev, z: rw.z }, kind: 'land' };
}
export function distanceTo(plane, target) {
  if (!target) return 0;
  return Math.round(Math.hypot(plane.x - target.x, plane.z - target.z));
}
export function missionChecklist(state) {
  return [
    { label: 'Three dawn rings', done: state.ringsDone >= 3 },
    { label: 'Harbour mail drop', done: state.dropDone },
    { label: 'Storm Rock landing', done: state.stormDone },
    { label: 'Home before breakfast', done: state.homeDone },
  ];
}
