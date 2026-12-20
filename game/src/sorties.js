// Fifteen sorties over four island chains, and the three weather fronts
// that change how each one flies. A sortie is a list of objective steps;
// each step type is a real mechanic in main.js, not menu text:
// ring, drop, land, lowgate (below a ceiling), photo (Space shutter),
// pickup (low and slow), fragile (cargo that breaks), glide (no power).
import { RINGS, FINAL_RINGS, DROP_TARGETS, PHOTO_POINTS } from './terrain.js';

export const CHAINS = [
  { id: 'dawn', name: 'Dawn Post', blurb: 'Rings, harbour mail, and the Storm Rock strip.' },
  { id: 'west', name: 'West Pans', blurb: 'Low gates, brine jars, and a night landing.' },
  { id: 'east', name: 'East Chain', blurb: 'Photo recon, crosswind drops, Ember Pan, a short strip.' },
  { id: 'north', name: 'North Chain', blurb: 'Rescue pickup, a dead engine, night approach, then home.' },
];

// Three fronts. Each one changes wind, gust, visibility or rain in the
// flight model and the renderer. Clear dawn is the baseline, not a front.
export const FRONTS = {
  clear: {
    id: 'clear', name: 'Clear dawn', windX: 1.2, windZ: 0, gust: 0,
    rain: 0, fog: 0, dark: 0, note: 'Light air, long sight lines.',
  },
  tradewind: {
    id: 'tradewind', name: 'Tradewind front', windX: 7.5, windZ: -2, gust: 1.6,
    rain: 0, fog: 0.08, dark: 0.05, note: 'Steady crosswind pushes every drop east.',
  },
  squall: {
    id: 'squall', name: 'Squall front', windX: -8.5, windZ: 3.5, gust: 5.2,
    rain: 1, fog: 0.32, dark: 0.42, note: 'Gusts, rain, and a grey sea. Hold the strip.',
  },
  nightfog: {
    id: 'nightfog', name: 'Night fog front', windX: 2.2, windZ: 1.2, gust: 0.7,
    rain: 0, fog: 0.55, dark: 0.86, note: 'Dark and foggy. Runway lamps carry the approach.',
  },
};
export const FRONT_LIST = [FRONTS.tradewind, FRONTS.squall, FRONTS.nightfog];

// Deterministic weather at time t: gusts are sines of the clock, never
// unseeded random, so a replayed sortie meets the same air.
export function frontEnvironment(front, t, windScale = 1) {
  const g = front.gust;
  return {
    windX: (front.windX + Math.sin(t * 0.9) * g) * windScale,
    windZ: (front.windZ + Math.cos(t * 0.73) * g * 0.6) * windScale,
    turbulence: g > 3 ? Math.sin(t * 2.7) * 1.9 + Math.sin(t * 4.3) * 1.1 : g * Math.sin(t * 1.8) * 0.3,
    rain: front.rain, fog: front.fog, dark: front.dark, storm: front.id === 'squall',
    frontName: front.name,
  };
}
export function windLabel(env) {
  const speed = Math.round(Math.hypot(env.windX, env.windZ) * 1.94);
  const dir = Math.abs(env.windX) > Math.abs(env.windZ)
    ? (env.windX > 0 ? 'from west' : 'from east')
    : (env.windZ > 0 ? 'from south' : 'from north');
  return `${speed} kt ${dir}`;
}

const ringStep = (ring, label) => ({ kind: 'ring', ring, label, target: ring, marker: 'RING' });
const dropStep = (target, label) => ({ kind: 'drop', target: { ...target, y: 60 }, dropTarget: target, label, marker: 'POST FLAG' });
const landStep = (runway, label, extra = {}) => ({ kind: 'land', runway, label, marker: 'LAND HERE', ...extra });
const gateStep = (x, z, maxAlt, label) => ({
  kind: 'lowgate', maxAlt, label, marker: 'LOW GATE',
  target: { x, y: Math.min(70, maxAlt - 15), z },
});
const photoStep = (point) => ({
  kind: 'photo', point, label: `Photograph ${point.name} (Space)`,
  target: point, marker: 'PHOTO',
});

export const SORTIES = [
  {
    id: 'dawn-rings', chain: 'dawn', name: 'Dawn Rings', front: 'clear',
    brief: 'Take off north and thread the three gold rings.',
    start: { runway: 'home' }, par: 150, reward: 60, fuel: 100,
    steps: RINGS.map((r, i) => ringStep(r, `Thread ring ${i + 1} of 3`)),
    radio: ['Home tower: rings are lit, wind is kind.', 'Ring Islet: we see you. Keep the speed up.', 'Home tower: clean flying. Harbour mail next.'],
  },
  {
    id: 'harbour-drop', chain: 'dawn', name: 'Harbour Drop', front: 'tradewind',
    brief: 'Drop the mail sack on the Drop Isle flag. Lead the crosswind.',
    start: { x: 260, y: 210, z: 1180, heading: 0.72, speedKt: 92, throttle: 0.58 },
    par: 95, reward: 70, fuel: 82,
    steps: [dropStep(DROP_TARGETS.harbour, 'Drop the sack on the flag (Space)')],
    radio: ['Drop Isle post: flag is up, tradewind is pushing east.', 'Drop Isle post: lead the flag, let the chute drift.', 'Drop Isle post: sack received.'],
  },
  {
    id: 'storm-rescue', chain: 'dawn', name: 'Storm Rock Rescue', front: 'squall',
    brief: 'Land the medicine crate on the short Storm Rock strip.',
    start: { x: -180, y: 230, z: 2050, heading: -0.62, speedKt: 90, throttle: 0.52 },
    par: 120, reward: 90, fuel: 46,
    steps: [landStep('storm', 'Land on the Storm Rock strip')],
    radio: ['Storm Rock: squall is on us, strip lamps are lit.', 'Storm Rock: gusts off the rock. Come in flat.', 'Storm Rock: medicine received. Thank you.'],
  },
  {
    id: 'low-west', chain: 'west', name: 'Low Over West Pan', front: 'tradewind',
    brief: 'Fly three salt gates below the ceiling. High does not count.',
    start: { runway: 'home' }, par: 170, reward: 80, fuel: 100,
    steps: [
      gateStep(-520, 420, 105, 'Gate 1: stay below 105 m'),
      gateStep(-900, 700, 95, 'Gate 2: stay below 95 m'),
      gateStep(-1280, 980, 90, 'Gate 3: stay below 90 m'),
      landStep('west', 'Land on the West Pan strip'),
    ],
    radio: ['West Pan: ceiling is low today, stay under it.', 'West Pan: salt crews are watching the gates.', 'West Pan: low and tidy. Strip is yours.'],
  },
  {
    id: 'brine-jars', chain: 'west', name: 'Brine Jars to South Pan', front: 'clear',
    brief: 'Fragile brine jars aboard. Gentle banks, soft touchdown.',
    start: { runway: 'west' }, par: 190, reward: 90, fuel: 100, fragile: true,
    steps: [landStep('south', 'Land gently at South Pan')],
    radio: ['South Pan: jars crack if you haul her around.', 'South Pan: easy does it on final.', 'South Pan: jars counted. Good hands.'],
  },
  {
    id: 'night-mail', chain: 'west', name: 'Night Mail to West Pan', front: 'nightfog',
    brief: 'Night fog. Follow the lamps and land at West Pan.',
    start: { x: -420, y: 190, z: 260, heading: -0.85, speedKt: 88, throttle: 0.55 },
    par: 130, reward: 100, fuel: 64,
    steps: [landStep('west', 'Land by lamplight at West Pan')],
    radio: ['West Pan: fog is thick, lamps are on the strip.', 'West Pan: we hear you. Trust the compass.', 'West Pan: mail is in. Kettle is on.'],
  },
  {
    id: 'photo-recon', chain: 'east', name: 'Photo Recon: East Terraces', front: 'clear',
    brief: 'Photograph three pans. Space fires the camera in range.',
    start: { runway: 'east' }, par: 300, reward: 110, fuel: 100,
    steps: PHOTO_POINTS.map(photoStep),
    radio: ['East Pan: camera ship, terraces first.', 'East Pan: gulls will scatter. Mind them.', 'East Pan: plates are sharp. Fine work.'],
  },
  {
    id: 'gull-drop', chain: 'east', name: 'Crosswind Drop at Gull Spit', front: 'tradewind',
    brief: 'A small flag, a strong tradewind. Drop low and lead it.',
    start: { x: 1080, y: 200, z: 900, heading: 0.85, speedKt: 90, throttle: 0.56 },
    par: 100, reward: 100, fuel: 76,
    steps: [dropStep(DROP_TARGETS.gull, 'Drop the sack on the Gull Spit flag (Space)')],
    radio: ['Gull Spit keeper: wind is hard from the west.', 'Gull Spit keeper: low pass, early release.', 'Gull Spit keeper: got it off the rocks.'],
  },
  {
    id: 'ember-survey', chain: 'east', name: 'Ember Pan Survey and Post', front: 'tradewind',
    brief: 'Photograph the Ember pools, drop the post, land at Kelp Cay.',
    start: { runway: 'kelp' }, par: 270, reward: 130, fuel: 92,
    steps: [
      photoStep(PHOTO_POINTS[2]),
      dropStep(DROP_TARGETS.ember, 'Drop the sack on the Ember Pan flag (Space)'),
      landStep('kelp', 'Land back at Kelp Cay'),
    ],
    radio: ['Kelp Cay: Ember pools first, camera ready.', 'Ember Pan: flag is up, tradewind pushing east.', 'Kelp Cay: plates and post both in. Fine circuit.'],
  },
  {
    id: 'kelp-short', chain: 'east', name: 'Short Strip at Kelp Cay', front: 'squall',
    brief: '240 metres of strip in a squall. Slow, flat, committed.',
    start: { x: 1120, y: 220, z: 1980, heading: 0.55, speedKt: 88, throttle: 0.5 },
    par: 120, reward: 120, fuel: 58,
    steps: [landStep('kelp', 'Land on the Kelp Cay short strip')],
    radio: ['Kelp Cay: strip is short and the squall is here.', 'Kelp Cay: threshold lamps, then brakes.', 'Kelp Cay: stopped with room. Well judged.'],
  },
  {
    id: 'widow-rescue', chain: 'north', name: 'Rescue Pickup at Widow Rock', front: 'tradewind',
    brief: 'Low slow pass to pick up the keeper, then land at Storm Rock.',
    start: { x: -980, y: 210, z: 1980, heading: -0.9, speedKt: 86, throttle: 0.52 },
    par: 210, reward: 130, fuel: 88,
    steps: [
      { kind: 'pickup', label: 'Pickup pass: low and slow over the flare', marker: 'PICKUP', target: { x: -1620, y: 80, z: 2380 } },
      landStep('storm', 'Land the keeper at Storm Rock'),
    ],
    radio: ['Widow Rock: flare is lit, keeper is waiting.', 'Widow Rock: low and slow, hook is ready.', 'Storm Rock: keeper is safe ashore.'],
  },
  {
    id: 'dead-engine', chain: 'north', name: 'Dead Engine to Far Pan', front: 'clear',
    brief: 'Engine is capped at idle. Trade height for speed and glide in.',
    start: { x: -60, y: 420, z: 2350, heading: 0.82, speedKt: 96, throttle: 0.2 },
    par: 150, reward: 130, fuel: 30, throttleCap: 0.22,
    steps: [landStep('far', 'Glide in and land at Far Pan')],
    radio: ['Far Pan: we copy, engine trouble. Strip is clear.', 'Far Pan: keep her nose down, speed is life.', 'Far Pan: dead stick and down safe.'],
  },
  {
    id: 'north-night', chain: 'north', name: 'North Salt Night Approach', front: 'nightfog',
    brief: 'Thread the north ring, then ride the PAPI lights into North Salt.',
    start: { x: -40, y: 300, z: 2980, heading: -0.18, speedKt: 90, throttle: 0.54 },
    par: 170, reward: 140, fuel: 66,
    steps: [
      ringStep({ x: -120, y: 205, z: 3380, r: 74 }, 'Thread the north approach ring'),
      landStep('north', 'Land by PAPI lights at North Salt'),
    ],
    radio: ['North Salt: fog down, PAPI lights are on the threshold.', 'North Salt: two white, two red and you are on slope.', 'North Salt: down safe. The north post is open.'],
  },
  {
    id: 'far-fragile', chain: 'north', name: 'Far Pan Fragile Post', front: 'squall',
    brief: 'Fragile jars, two low gates in the squall, then Far Pan.',
    start: { runway: 'north' }, par: 220, reward: 150, fuel: 88, fragile: true,
    steps: [
      gateStep(170, 3560, 100, 'Gate 1: stay below 100 m'),
      gateStep(470, 3340, 95, 'Gate 2: stay below 95 m'),
      landStep('far', 'Land gently at Far Pan'),
    ],
    radio: ['Far Pan: jars aboard and the squall is up. Gentle hands.', 'Far Pan: low gates, soft banks, mind the gusts.', 'Far Pan: jars counted in the rain. Good hands.'],
  },
  {
    id: 'three-fronts', chain: 'north', name: 'Three Fronts Home', front: 'tradewind',
    brief: 'Two rings, a home drop, then land. The weather turns twice.',
    start: { x: 820, y: 260, z: 3150, heading: -2.75, speedKt: 94, throttle: 0.6 },
    par: 330, reward: 180, fuel: 100,
    steps: [
      { ...ringStep(FINAL_RINGS[0], 'Thread the north ring'), front: 'tradewind' },
      { ...ringStep(FINAL_RINGS[1], 'Thread the home ring'), front: 'squall' },
      { ...dropStep(DROP_TARGETS.home, 'Drop the last sack at Home Salt (Space)'), front: 'nightfog' },
      { ...landStep('home', 'Land home and finish the season'), front: 'nightfog' },
    ],
    radio: ['North Salt: season final. Three fronts between you and home.', 'Home tower: squall first, then fog. Lamps are lit.', 'Home tower: season complete. Welcome home.'],
  },
];

export function sortieById(id) {
  return SORTIES.find((s) => s.id === id) || SORTIES[0];
}
export function chainSorties(chainId) {
  return SORTIES.filter((s) => s.chain === chainId);
}
export function stepFront(sortie, stepIndex) {
  const step = sortie.steps[stepIndex];
  return FRONTS[(step && step.front) || sortie.front] || FRONTS.clear;
}
export function depthCounts() {
  return {
    sorties: SORTIES.length,
    chains: CHAINS.length,
    fronts: FRONT_LIST.length,
  };
}
