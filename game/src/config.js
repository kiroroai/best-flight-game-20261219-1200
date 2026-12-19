// Saltpost palette and shared constants. One dawn style everywhere:
// peach sky, deep teal sea, white and ochre salt terraces, brick red plane.
export const PALETTE = {
  skyTop: '#f2a97e', skyMid: '#f8cfa4', skyLow: '#fdeeda',
  sun: '#fff3cf', sea: '#14555a', seaDeep: '#0d3f45', seaFoam: '#bfe3da',
  salt: '#fdf6e9', saltShade: '#f0dcba', ochre: '#d99a4e', ochreDeep: '#b97a35',
  pool: '#7fb8ad', rock: '#8a6a52', grass: '#7d9b5a',
  brick: '#b3402a', brickDeep: '#8c2f1e', cream: '#f7ead2', ink: '#22333a',
  panel: 'rgba(18,42,47,0.88)', panelEdge: '#d99a4e', hudText: '#fdf6e9',
  hudDim: '#c8d8d2', gold: '#e8b13c', warn: '#e4572e', good: '#7fc97f',
};
export const WORLD = {
  seaLevel: 0,
  gravity: 9.8,
  stallSpeedKt: 46,
  maxSpeedKt: 148,
  cruiseThrottle: 0.62,
};
export const FONT = 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const headingDeg = (h) => ((Math.round(h * 180 / Math.PI) % 360) + 360) % 360;
export function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
