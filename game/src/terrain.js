// The salt archipelago: four island chains, ground height, runways,
// drop targets, photo points. Coordinates are metres, x east, z north,
// y up. Heading 0 faces north (+z). Every named place here is flown to
// by at least one of the fifteen sorties in sorties.js.
export const ISLANDS = [
  { name: 'Home Salt', x: 0, z: 0, r: 470, h: 52, town: true, lighthouse: true, chain: 'Dawn Post' },
  { name: 'Ring Islet', x: 330, z: 1080, r: 300, h: 40, town: false, lighthouse: false, chain: 'Dawn Post' },
  { name: 'Drop Isle', x: 980, z: 1980, r: 390, h: 48, town: true, lighthouse: false, chain: 'Dawn Post' },
  { name: 'Storm Rock', x: -780, z: 2920, r: 350, h: 64, town: false, lighthouse: true, chain: 'North Chain' },
  { name: 'West Pan', x: -1150, z: 850, r: 330, h: 36, town: true, lighthouse: false, chain: 'West Pans' },
  { name: 'East Pan', x: 1280, z: 620, r: 360, h: 42, town: true, lighthouse: false, chain: 'East Chain' },
  { name: 'Middle Pan', x: -430, z: 1980, r: 260, h: 30, town: false, lighthouse: false, chain: 'West Pans' },
  { name: 'Far Pan', x: 720, z: 3080, r: 320, h: 44, town: false, lighthouse: false, chain: 'North Chain' },
  { name: 'South Pan', x: -620, z: -720, r: 300, h: 34, town: true, lighthouse: false, chain: 'West Pans' },
  { name: 'Gull Spit', x: 1780, z: 1520, r: 280, h: 30, town: false, lighthouse: false, chain: 'East Chain' },
  { name: 'Kelp Cay', x: 1520, z: 2620, r: 300, h: 46, town: true, lighthouse: false, chain: 'East Chain' },
  { name: 'Widow Rock', x: -1620, z: 2380, r: 260, h: 58, town: false, lighthouse: true, chain: 'North Chain' },
  { name: 'Tern Bank', x: -1920, z: 620, r: 270, h: 28, town: false, lighthouse: false, chain: 'West Pans' },
  { name: 'North Salt', x: -180, z: 3820, r: 380, h: 50, town: true, lighthouse: false, chain: 'North Chain' },
  { name: 'Ember Pan', x: 940, z: 3920, r: 310, h: 40, town: false, lighthouse: false, chain: 'East Chain' },
];
export const RUNWAYS = [
  { id: 'home', name: 'Home runway', x: 0, z: 0, heading: 0, length: 560, width: 44, elev: 20 },
  { id: 'storm', name: 'Storm Rock strip', x: -780, z: 2920, heading: 0.35, length: 300, width: 34, elev: 34 },
  { id: 'west', name: 'West Pan strip', x: -1150, z: 850, heading: -0.4, length: 360, width: 38, elev: 18 },
  { id: 'south', name: 'South Pan strip', x: -620, z: -720, heading: 0.9, length: 340, width: 38, elev: 17 },
  { id: 'east', name: 'East Pan runway', x: 1280, z: 620, heading: 0.5, length: 420, width: 42, elev: 21 },
  { id: 'kelp', name: 'Kelp Cay short strip', x: 1520, z: 2620, heading: -0.25, length: 240, width: 30, elev: 26 },
  { id: 'far', name: 'Far Pan strip', x: 720, z: 3080, heading: 0.2, length: 330, width: 36, elev: 23 },
  { id: 'north', name: 'North Salt runway', x: -180, z: 3820, heading: 0, length: 460, width: 42, elev: 25 },
];
export function runwayById(id) {
  return RUNWAYS.find((rw) => rw.id === id) || RUNWAYS[0];
}
// Ring radius is shared by the drawing and the pass test, so the hoop
// the player sees is exactly the hoop that counts.
export const RINGS = [
  { x: 0, y: 150, z: 760, r: 80 },
  { x: 230, y: 185, z: 1280, r: 80 },
  { x: 40, y: 165, z: 1720, r: 80 },
];
export const FINAL_RINGS = [
  { x: 420, y: 210, z: 2450, r: 74 },
  { x: 120, y: 175, z: 1250, r: 74 },
];
export const DROP_TARGETS = {
  harbour: { id: 'harbour', name: 'Drop Isle post flag', x: 980, z: 1980, r: 95 },
  gull: { id: 'gull', name: 'Gull Spit flag', x: 1780, z: 1520, r: 80 },
  home: { id: 'home', name: 'Home Salt flag', x: 300, z: -300, r: 85 },
  ember: { id: 'ember', name: 'Ember Pan flag', x: 940, z: 3920, r: 85 },
};
export const DROP_TARGET = DROP_TARGETS.harbour;
export const PHOTO_POINTS = [
  { name: 'East Pan terraces', x: 1280, z: 620, y: 60 },
  { name: 'Gull Spit rookery', x: 1780, z: 1520, y: 45 },
  { name: 'Ember Pan pools', x: 940, z: 3920, y: 55 },
];
export const LIGHTHOUSES = [
  { x: 300, z: -260, baseY: 26 },
  { x: -560, z: 3120, baseY: 30 },
  { x: -1480, z: 2520, baseY: 34 },
];

function islandHeight(isl, x, z) {
  const d = Math.hypot(x - isl.x, z - isl.z);
  if (d >= isl.r) return 0;
  const t = 1 - (d / isl.r) * (d / isl.r);
  // Stepped salt terraces: quantise the dome into flat pans.
  const steps = 6;
  return Math.max(4, Math.floor(t * steps) / steps * isl.h + 4);
}
export function runwayLocal(rw, x, z) {
  const dx = x - rw.x, dz = z - rw.z;
  const along = dx * Math.sin(rw.heading) + dz * Math.cos(rw.heading);
  const across = dx * Math.cos(rw.heading) - dz * Math.sin(rw.heading);
  return { along, across };
}
export function onRunway(rw, x, z, margin = 0) {
  const { along, across } = runwayLocal(rw, x, z);
  return Math.abs(along) <= rw.length / 2 + margin && Math.abs(across) <= rw.width / 2 + margin;
}
export function groundHeightAt(x, z) {
  for (const rw of RUNWAYS) if (onRunway(rw, x, z, 26)) return rw.elev;
  let h = 0;
  for (const isl of ISLANDS) h = Math.max(h, islandHeight(isl, x, z));
  return h;
}
export function nearestRunway(x, z) {
  let best = RUNWAYS[0], bestD = Infinity;
  for (const rw of RUNWAYS) {
    const d = Math.hypot(x - rw.x, z - rw.z);
    if (d < bestD) { bestD = d; best = rw; }
  }
  return { runway: best, distance: bestD };
}
export function townHouses(isl) {
  // Deterministic little harbour town: rows of houses near the shore.
  const houses = [];
  if (!isl.town) return houses;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 1.5 + isl.x * 0.001;
    const rr = isl.r * (0.52 + ((i * 37) % 10) / 38);
    houses.push({
      x: isl.x + Math.cos(a) * rr, z: isl.z + Math.sin(a) * rr,
      w: 16 + (i % 4) * 4, h: 12 + ((i * 13) % 3) * 6, roof: i % 3,
    });
  }
  return houses;
}
