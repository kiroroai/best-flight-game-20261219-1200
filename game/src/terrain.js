// The salt archipelago: island data, ground height, runways, landmarks.
// Coordinates are metres. x east, z north, y up. Heading 0 faces north (+z).
export const ISLANDS = [
  { name: 'Home Salt', x: 0, z: 0, r: 470, h: 52, town: true, lighthouse: true },
  { name: 'Ring Islet', x: 330, z: 1080, r: 300, h: 40, town: false, lighthouse: false },
  { name: 'Drop Isle', x: 980, z: 1980, r: 390, h: 48, town: true, lighthouse: false },
  { name: 'Storm Rock', x: -780, z: 2920, r: 350, h: 64, town: false, lighthouse: true },
  { name: 'West Pan', x: -1150, z: 850, r: 330, h: 36, town: false, lighthouse: false },
  { name: 'East Pan', x: 1280, z: 620, r: 360, h: 42, town: true, lighthouse: false },
  { name: 'Middle Pan', x: -430, z: 1980, r: 260, h: 30, town: false, lighthouse: false },
  { name: 'Far Pan', x: 720, z: 3080, r: 320, h: 44, town: false, lighthouse: false },
  { name: 'South Pan', x: -620, z: -720, r: 300, h: 34, town: false, lighthouse: false },
];
export const RUNWAYS = [
  { id: 'home', name: 'Home runway', x: 0, z: 0, heading: 0, length: 560, width: 44, elev: 20 },
  { id: 'storm', name: 'Storm Rock strip', x: -780, z: 2920, heading: 0.35, length: 300, width: 34, elev: 34 },
];
// Ring radius is shared by the drawing and the pass test, so the hoop
// the player sees is exactly the hoop that counts.
export const RINGS = [
  { x: 0, y: 150, z: 760, r: 80 },
  { x: 230, y: 185, z: 1280, r: 80 },
  { x: 40, y: 165, z: 1720, r: 80 },
];
export const DROP_TARGET = { x: 980, z: 1980, r: 95 };
export const LIGHTHOUSES = [
  { x: 300, z: -260, baseY: 26 },
  { x: -560, z: 3120, baseY: 30 },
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
