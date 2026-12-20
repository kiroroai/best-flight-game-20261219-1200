// Pseudo 3D world rendering: own polygon projection, no library.
// Camera sits behind and above the plane, looking along its heading.
import { PALETTE, clamp, seededRandom } from './config.js';
import { ISLANDS, RUNWAYS, LIGHTHOUSES, townHouses, groundHeightAt } from './terrain.js';
import { approachSlope } from './flight-model.js';

export function makeCamera(plane, w, h) {
  const back = 95, up = 34;
  return {
    x: plane.x - Math.sin(plane.heading) * back,
    y: plane.y + up,
    z: plane.z - Math.cos(plane.heading) * back,
    heading: plane.heading, bank: plane.bank, w, h,
    focal: h * 1.05, horizon: h * 0.42,
  };
}
export function project(cam, x, y, z) {
  const dx = x - cam.x, dz = z - cam.z, dy = y - cam.y;
  const sin = Math.sin(cam.heading), cos = Math.cos(cam.heading);
  const fwd = dx * sin + dz * cos;
  const right = dx * cos - dz * sin;
  if (fwd < 6) return null;
  let sx = cam.w / 2 + (right / fwd) * cam.focal;
  let sy = cam.horizon - (dy / fwd) * cam.focal;
  // Roll the whole view a little against the bank so turns read on screen.
  const roll = -cam.bank * 0.38;
  const cx = cam.w / 2, cy = cam.horizon;
  const rx = sx - cx, ry = sy - cy;
  sx = cx + rx * Math.cos(roll) - ry * Math.sin(roll);
  sy = cy + rx * Math.sin(roll) + ry * Math.cos(roll);
  return { x: sx, y: sy, depth: fwd, scale: cam.focal / fwd };
}
function poly(ctx, cam, pts, fill, stroke) {
  const screen = [];
  for (const [x, y, z] of pts) {
    const p = project(cam, x, y, z);
    if (!p) return false;
    screen.push(p);
  }
  ctx.beginPath();
  screen.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.4; ctx.stroke(); }
  return true;
}

export function drawSky(ctx, cam, env, t) {
  const storm = env.storm, dark = env.dark || 0;
  const g = ctx.createLinearGradient(0, 0, 0, cam.horizon + 90);
  if (dark > 0.6) { g.addColorStop(0, '#101c2e'); g.addColorStop(0.7, '#24334a'); g.addColorStop(1, '#4a4a55'); }
  else if (storm) { g.addColorStop(0, '#4c5a63'); g.addColorStop(0.7, '#7d8b8d'); g.addColorStop(1, '#a8aca0'); }
  else { g.addColorStop(0, PALETTE.skyTop); g.addColorStop(0.55, PALETTE.skyMid); g.addColorStop(1, PALETTE.skyLow); }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cam.w, cam.h);
  if (!storm && dark <= 0.6) {
    // Low dawn sun ahead-left, with a soft halo.
    const sx = cam.w * 0.72, sy = cam.horizon - 92;
    const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
    halo.addColorStop(0, 'rgba(255,243,207,0.95)');
    halo.addColorStop(0.25, 'rgba(255,214,150,0.55)');
    halo.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.sun; ctx.fill();
  }
  drawCloudLayer(ctx, cam, storm || dark > 0.6, t);
}

const CLOUDS = (() => {
  const rnd = seededRandom(712367);
  return Array.from({ length: 70 }, () => ({
    x: (rnd() - 0.5) * 5200, z: rnd() * 4600 - 700, y: 300 + rnd() * 260,
    s: 90 + rnd() * 190, dark: rnd(),
  }));
})();
function drawCloudLayer(ctx, cam, storm, t) {
  const sorted = CLOUDS.map((c) => ({ c, p: project(cam, c.x, c.y, c.z) }))
    .filter((o) => o.p && o.p.depth < 4200)
    .sort((a, b) => b.p.depth - a.p.depth);
  for (const { c, p } of sorted) {
    const wdt = c.s * p.scale * 2.4, hgt = wdt * 0.3;
    if (wdt < 14 || p.y < -80 || p.y > cam.horizon + 60) continue;
    ctx.fillStyle = storm
      ? `rgba(${58 + c.dark * 30},${68 + c.dark * 26},${74 + c.dark * 22},0.88)`
      : 'rgba(253,240,224,0.82)';
    for (const [ox, oy, s] of [[-0.32, 0.08, 0.62], [0, -0.1, 1], [0.34, 0.06, 0.7]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + ox * wdt, p.y + oy * hgt, wdt * 0.34 * s, hgt * 0.52 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!storm) {
      ctx.fillStyle = 'rgba(240,180,140,0.35)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + hgt * 0.34, wdt * 0.42, hgt * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawSea(ctx, cam, env, t) {
  const storm = env.storm, dark = env.dark || 0;
  const g = ctx.createLinearGradient(0, cam.horizon, 0, cam.h);
  g.addColorStop(0, dark > 0.6 ? '#122a38' : storm ? '#33565c' : '#2a7a7d');
  g.addColorStop(0.35, PALETTE.sea);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, cam.horizon - 2, cam.w, cam.h - cam.horizon + 2);
  // Wave dashes on a snapped grid so the sea visibly moves under the plane.
  const step = 130, range = 2600;
  const ox = Math.round(cam.x / step) * step, oz = Math.round(cam.z / step) * step;
  ctx.strokeStyle = storm ? 'rgba(220,235,230,0.5)' : 'rgba(191,227,218,0.55)';
  ctx.lineCap = 'round';
  for (let gx = -range; gx <= range; gx += step) {
    for (let gz = -step; gz <= range; gz += step) {
      const x = ox + gx + ((gx * 7 + gz * 13) % 50), z = oz + gz;
      const p = project(cam, x, 0, z);
      if (!p || p.y > cam.h || p.x < -60 || p.x > cam.w + 60) continue;
      const len = clamp(26 * p.scale, 2, 46);
      ctx.lineWidth = clamp(2.4 * p.scale, 0.7, 3.4);
      ctx.beginPath(); ctx.moveTo(p.x - len / 2, p.y); ctx.lineTo(p.x + len / 2, p.y); ctx.stroke();
    }
  }
}

const TERRACE_FILLS = ['#c8a06b', '#f0dcba', '#fdf6e9', '#e9c98f', '#fdf6e9', '#7fb8ad', '#fdf6e9'];
export function drawIsland(ctx, cam, isl, storm, dark = 0) {
  const layers = 7;
  for (let i = 0; i < layers; i++) {
    const f = i / layers;
    const r = isl.r * (1 - f * 0.82);
    const y = 3 + f * isl.h;
    const pts = [];
    const seg = 30;
    for (let s = 0; s < seg; s++) {
      const a = (s / seg) * Math.PI * 2;
      const wob = 1 + 0.07 * Math.sin(a * 3 + isl.x * 0.01) + 0.05 * Math.cos(a * 5 + isl.z * 0.01);
      pts.push([isl.x + Math.cos(a) * r * wob, y, isl.z + Math.sin(a) * r * wob]);
    }
    let fill = TERRACE_FILLS[i];
    if (dark > 0.6) fill = ['#2e3440', '#3d4450', '#4c5462', '#3d4450', '#4c5462', '#2c4a4c', '#4c5462'][i];
    else if (storm) fill = ['#6d6a5e', '#8b8672', '#a49d86', '#8b8672', '#a49d86', '#5d7a76', '#a49d86'][i];
    poly(ctx, cam, pts, fill, 'rgba(122,84,48,0.35)');
  }
  // Salt pan glints on the top terrace.
  const top = project(cam, isl.x, isl.h + 6, isl.z);
  if (top && top.depth < 2400) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(top.x, top.y, isl.r * 0.16 * top.scale, isl.r * 0.05 * top.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawRunway(ctx, cam, rw, active, lampScale = 1) {
  const sin = Math.sin(rw.heading), cos = Math.cos(rw.heading);
  const corner = (along, across) => [
    rw.x + sin * along + cos * across, rw.elev + 1.2, rw.z + cos * along - sin * across,
  ];
  const hl = rw.length / 2, hw = rw.width / 2;
  poly(ctx, cam, [corner(-hl, -hw), corner(hl, -hw), corner(hl, hw), corner(-hl, hw)], '#3c4a4d', '#f7ead2');
  // Threshold bars and centreline dashes.
  for (let i = -2; i <= 2; i++) {
    poly(ctx, cam, [corner(-hl + 8, i * 8 - 2.4), corner(-hl + 34, i * 8 - 2.4),
      corner(-hl + 34, i * 8 + 2.4), corner(-hl + 8, i * 8 + 2.4)], '#fdf6e9');
  }
  for (let d = -hl + 60; d < hl - 40; d += 64) {
    poly(ctx, cam, [corner(d, -1.8), corner(d + 30, -1.8), corner(d + 30, 1.8), corner(d, 1.8)], '#f2c14e');
  }
  // Edge lights, lit warm: the strip reads at a glance in the screenshots.
  for (let d = -hl; d <= hl; d += 56) {
    for (const side of [-hw - 5, hw + 5]) {
      const [x, y, z] = corner(d, side);
      const p = project(cam, x, y + 2, z);
      if (!p) continue;
      const r = clamp(3.2 * p.scale * lampScale, 1.4, 6 * lampScale);
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#ffd97a' : '#e8cfa0'; ctx.fill();
    }
  }
}

// PAPI row beside the active threshold: four lamp boxes whose colours
// come from approachSlope, so the row the pilot flies toward and the
// HUD repeater always agree. Left of the strip, pilot's view order.
export function drawPapiLights(ctx, cam, plane, rw) {
  const approach = approachSlope(plane, rw);
  if (!plane.airborne || approach.distanceM < -80 || approach.distanceM > 2600) return;
  if (Math.abs(approach.acrossM) > 850) return;
  const sin = Math.sin(rw.heading), cos = Math.cos(rw.heading);
  const at = (along, across, y) => [
    rw.x + sin * along + cos * across, y, rw.z + cos * along - sin * across,
  ];
  const hl = rw.length / 2, hw = rw.width / 2;
  approach.lights.forEach((white, i) => {
    const across = -(hw + 16) - (3 - i) * 11;
    const along = -hl + 6;
    poly(ctx, cam, [
      at(along - 3.4, across - 3.6, rw.elev + 0.6), at(along + 3.4, across - 3.6, rw.elev + 0.6),
      at(along + 3.4, across + 3.6, rw.elev + 0.6), at(along - 3.4, across + 3.6, rw.elev + 0.6),
    ], '#22333a');
    const [x, , z] = at(along, across, rw.elev);
    const p = project(cam, x, rw.elev + 3.2, z);
    if (!p) return;
    const r = clamp(5.6 * p.scale, 2.4, 8.5);
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.9, 0, Math.PI * 2);
    ctx.fillStyle = white ? 'rgba(255,244,200,0.32)' : 'rgba(255,74,46,0.34)';
    ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = white ? '#fff8dc' : '#ff4a2e';
    ctx.fill();
    ctx.strokeStyle = 'rgba(24,32,36,0.85)'; ctx.lineWidth = 1.4; ctx.stroke();
    if (i === 0 && p.depth < 1900) {
      ctx.font = `800 ${clamp(14 * p.scale, 10, 15)}px system-ui, sans-serif`;
      ctx.textAlign = 'left';
      ctx.strokeStyle = 'rgba(18,42,47,0.85)'; ctx.lineWidth = 4;
      ctx.strokeText('PAPI', p.x - r, p.y - r * 2.6);
      ctx.fillStyle = '#fdf6e9';
      ctx.fillText('PAPI', p.x - r, p.y - r * 2.6);
    }
  });
}
// Drop sight reticle: dotted fall path from the plane and a ground
// ring where the sack would land if released now, coloured by whether
// that spot scores on the flag.
export function drawDropSight(ctx, cam, sight, target) {
  if (!sight || !target) return;
  ctx.fillStyle = 'rgba(253,246,233,0.85)';
  for (const pt of sight.path) {
    const p = project(cam, pt.x, pt.y, pt.z);
    if (!p) continue;
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp(2.6 * p.scale, 1.6, 4), 0, Math.PI * 2);
    ctx.fill();
  }
  const gy = groundHeightAt(sight.x, sight.z);
  const c = project(cam, sight.x, gy + 2, sight.z);
  if (!c) return;
  const offsetM = Math.round(Math.hypot(sight.x - target.x, sight.z - target.z));
  const scores = offsetM <= target.r;
  const rx = clamp(48 * c.scale, 16, 74), ry = rx * 0.42;
  ctx.strokeStyle = scores ? '#7fc97f' : '#e8b13c';
  ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(c.x - rx - 12, c.y); ctx.lineTo(c.x - rx * 0.35, c.y);
  ctx.moveTo(c.x + rx * 0.35, c.y); ctx.lineTo(c.x + rx + 12, c.y);
  ctx.moveTo(c.x, c.y - ry - 10); ctx.lineTo(c.x, c.y - ry * 0.35);
  ctx.moveTo(c.x, c.y + ry * 0.35); ctx.lineTo(c.x, c.y + ry + 10);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(c.x, c.y, 4.4, 0, Math.PI * 2);
  ctx.fillStyle = scores ? '#7fc97f' : '#e8b13c'; ctx.fill();
  const text = `SACK LANDS HERE · ${offsetM} m from flag`;
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(18,42,47,0.88)'; ctx.lineWidth = 4.5;
  ctx.strokeText(text, c.x, c.y - ry - 20);
  ctx.fillStyle = '#fdf6e9';
  ctx.fillText(text, c.x, c.y - ry - 20);
}

export function drawTown(ctx, cam, isl) {
  for (const house of townHouses(isl)) {
    const gy = groundHeightAt(house.x, house.z);
    const p = project(cam, house.x, gy, house.z);
    if (!p || p.depth > 2600) continue;
    const w = house.w * p.scale, h = house.h * p.scale;
    if (w < 2) continue;
    ctx.fillStyle = ['#f7ead2', '#f0dcba', '#e8d3ae'][house.roof];
    ctx.fillRect(p.x - w / 2, p.y - h, w, h);
    ctx.fillStyle = ['#b3402a', '#8c4a2d', '#a85b32'][house.roof];
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.62, p.y - h); ctx.lineTo(p.x, p.y - h * 1.45); ctx.lineTo(p.x + w * 0.62, p.y - h);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,205,110,0.95)';
    ctx.fillRect(p.x - w * 0.14, p.y - h * 0.62, Math.max(1.6, w * 0.26), Math.max(1.6, h * 0.3));
  }
}

export function drawLighthouse(ctx, cam, lh, t, storm) {
  const p = project(cam, lh.x, lh.baseY, lh.z);
  if (!p || p.depth > 3400) return;
  const h = 92 * p.scale, w = 15 * p.scale;
  if (h < 6) return;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#b3402a' : '#fdf6e9';
    const y0 = p.y - (h / 4) * (i + 1), y1 = p.y - (h / 4) * i;
    const w0 = w * (1 - i * 0.13), w1 = w * (1 - (i - 1) * 0.13);
    ctx.beginPath();
    ctx.moveTo(p.x - w1 / 2, y1); ctx.lineTo(p.x + w1 / 2, y1);
    ctx.lineTo(p.x + w0 / 2, y0); ctx.lineTo(p.x - w0 / 2, y0);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#22333a';
  ctx.fillRect(p.x - w * 0.34, p.y - h - 7 * p.scale, w * 0.68, 8 * p.scale);
  const lampY = p.y - h - 3 * p.scale;
  ctx.beginPath(); ctx.arc(p.x, lampY, Math.max(2, 4.5 * p.scale), 0, Math.PI * 2);
  ctx.fillStyle = '#ffd97a'; ctx.fill();
  // Rotating beam, stronger in the storm.
  const sweep = Math.sin(t * 0.7 + lh.x) * 0.9;
  ctx.save();
  ctx.globalAlpha = storm ? 0.4 : 0.22;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(p.x, lampY);
  ctx.lineTo(p.x + Math.cos(sweep) * 340 * p.scale, lampY + Math.sin(sweep) * 60 * p.scale - 26 * p.scale);
  ctx.lineTo(p.x + Math.cos(sweep) * 340 * p.scale, lampY + Math.sin(sweep) * 60 * p.scale + 26 * p.scale);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawRing(ctx, cam, ring, state, t) {
  const pts = [];
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    pts.push([ring.x + Math.cos(a) * ring.r, ring.y + Math.sin(a) * ring.r, ring.z]);
  }
  const screen = pts.map(([x, y, z]) => project(cam, x, y, z));
  if (screen.some((p) => !p)) return;
  const pulse = state === 'next' ? 1 + Math.sin(t * 4) * 0.12 : 1;
  ctx.lineCap = 'round';
  // Dark rim under the gold so the hoop keeps its edge against pale sky.
  // The objective marker carries the RING label, so none is drawn here.
  const rim = clamp(14 * screen[0].scale * pulse, 5, 26);
  ctx.beginPath();
  screen.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.strokeStyle = 'rgba(58,38,18,0.85)';
  ctx.lineWidth = rim;
  ctx.stroke();
  ctx.beginPath();
  screen.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.strokeStyle = state === 'done' ? 'rgba(127,201,127,0.9)' : '#e8b13c';
  ctx.lineWidth = clamp(9 * screen[0].scale * pulse, 3, 18);
  ctx.stroke();
  ctx.beginPath();
  screen.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.strokeStyle = 'rgba(255,243,207,0.9)';
  ctx.lineWidth = clamp(2.2 * screen[0].scale, 1, 5);
  ctx.stroke();
}

export function drawDropTarget(ctx, cam, t, target) {
  const gy = groundHeightAt(target.x, target.z);
  for (const [r, fill] of [[target.r, 'rgba(179,64,42,0.85)'], [target.r * 0.62, '#fdf6e9'], [target.r * 0.34, '#b3402a']]) {
    const pts = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      pts.push([target.x + Math.cos(a) * r, gy + 2, target.z + Math.sin(a) * r]);
    }
    poly(ctx, cam, pts, fill);
  }
  const poleBase = project(cam, target.x, gy, target.z);
  const poleTop = project(cam, target.x, gy + 58, target.z);
  if (poleBase && poleTop) {
    ctx.strokeStyle = '#22333a'; ctx.lineWidth = clamp(3 * poleBase.scale, 1.5, 5);
    ctx.beginPath(); ctx.moveTo(poleBase.x, poleBase.y); ctx.lineTo(poleTop.x, poleTop.y); ctx.stroke();
    const fw = 46 * poleTop.scale, fh = 26 * poleTop.scale;
    const wave = Math.sin(t * 6) * fh * 0.16;
    ctx.fillStyle = '#b3402a';
    ctx.beginPath();
    ctx.moveTo(poleTop.x, poleTop.y);
    ctx.quadraticCurveTo(poleTop.x + fw * 0.55, poleTop.y + wave, poleTop.x + fw, poleTop.y + fh * 0.32 + wave);
    ctx.quadraticCurveTo(poleTop.x + fw * 0.55, poleTop.y + fh * 0.7, poleTop.x, poleTop.y + fh);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fdf6e9';
    ctx.font = `700 ${clamp(15 * poleTop.scale, 11, 26)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('POST', poleTop.x + fw * 0.45, poleTop.y + fh * 0.72);
  }
}

export function drawPackage(ctx, cam, pkg) {
  if (!pkg) return;
  const p = project(cam, pkg.x, pkg.y, pkg.z);
  if (!p) return;
  const s = clamp(17 * p.scale, 6, 40);
  if (!pkg.landed) {
    ctx.strokeStyle = 'rgba(253,246,233,0.9)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y - s * 1.5); ctx.lineTo(p.x, p.y);
    ctx.moveTo(p.x + s, p.y - s * 1.5); ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.fillStyle = '#e8b13c';
    ctx.beginPath(); ctx.arc(p.x, p.y - s * 1.5, s * 0.95, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(58,38,18,0.8)'; ctx.lineWidth = 1.8; ctx.stroke();
  }
  ctx.fillStyle = '#a8763e';
  ctx.fillRect(p.x - s * 0.55, p.y - s * 0.4, s * 1.1, s * 0.85);
  ctx.strokeStyle = '#6d4a24'; ctx.lineWidth = 1.6;
  ctx.strokeRect(p.x - s * 0.55, p.y - s * 0.4, s * 1.1, s * 0.85);
  ctx.beginPath();
  ctx.moveTo(p.x - s * 0.55, p.y); ctx.lineTo(p.x + s * 0.55, p.y);
  ctx.stroke();
}

export function drawObjectiveMarker(ctx, cam, target, label) {
  if (!target) return;
  const p = project(cam, target.x, (target.y ?? 60) + 46, target.z);
  const cx = p ? clamp(p.x, 70, cam.w - 70) : cam.w / 2;
  const cy = p ? clamp(p.y, 96, cam.h - 190) : 120;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#e8b13c';
  ctx.strokeStyle = '#22333a'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 16); ctx.lineTo(-11, -4); ctx.lineTo(11, -4); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fdf6e9';
  ctx.strokeStyle = 'rgba(18,42,47,0.85)'; ctx.lineWidth = 4;
  ctx.strokeText(label, 0, -14);
  ctx.fillText(label, 0, -14);
  ctx.restore();
}

export function drawRain(ctx, cam, t, seed) {
  const rnd = seededRandom(seed);
  ctx.strokeStyle = 'rgba(220,235,240,0.55)';
  ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 240; i++) {
    const x = rnd() * cam.w, y = ((rnd() + t * 0.9) % 1) * cam.h;
    ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(40,58,66,0.18)';
  ctx.fillRect(0, 0, cam.w, cam.h);
}

// Low gate: two striped poles and a ceiling bar at the exact height
// the objective test uses, so the limit is seen, not just read.
export function drawLowGate(ctx, cam, step, t) {
  const gy = 0;
  for (const side of [-70, 70]) {
    const base = project(cam, step.target.x + side, gy, step.target.z);
    const top = project(cam, step.target.x + side, step.maxAlt, step.target.z);
    if (!base || !top) continue;
    ctx.strokeStyle = '#b3402a';
    ctx.lineWidth = clamp(4 * base.scale, 2, 7);
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(top.x, top.y, clamp(5 * base.scale, 2.5, 8), 0, Math.PI * 2);
    ctx.fillStyle = '#ffd97a'; ctx.fill();
  }
  const left = project(cam, step.target.x - 70, step.maxAlt, step.target.z);
  const right = project(cam, step.target.x + 70, step.maxAlt, step.target.z);
  if (left && right) {
    ctx.strokeStyle = 'rgba(232,177,60,0.95)';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 9]);
    ctx.beginPath(); ctx.moveTo(left.x, left.y); ctx.lineTo(right.x, right.y); ctx.stroke();
    ctx.setLineDash([]);
  }
}
// Photo point: a survey cross on the ground with corner brackets, the
// framing the camera test measures distance against.
export function drawPhotoPoint(ctx, cam, point) {
  const gy = groundHeightAt(point.x, point.z);
  const c = project(cam, point.x, gy + 2, point.z);
  if (!c) return;
  const s = clamp(90 * c.scale, 18, 130);
  ctx.strokeStyle = '#fdf6e9'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    ctx.beginPath();
    ctx.moveTo(c.x + sx * s, c.y + sy * s * 0.42 - sy * 16);
    ctx.lineTo(c.x + sx * s, c.y + sy * s * 0.42);
    ctx.lineTo(c.x + sx * s - sx * 22, c.y + sy * s * 0.42);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(c.x, c.y, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b13c'; ctx.fill();
}
// Rescue flare: red smoke column the pickup pass is judged against.
export function drawPickupFlare(ctx, cam, target, t) {
  const gy = groundHeightAt(target.x, target.z);
  for (let i = 0; i < 7; i++) {
    const f = ((t * 0.35 + i / 7) % 1);
    const p = project(cam, target.x + Math.sin(t + i) * 6, gy + 8 + f * 95, target.z);
    if (!p) continue;
    ctx.beginPath();
    ctx.arc(p.x, p.y, clamp((8 + f * 26) * p.scale, 3, 42), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(228,87,46,${0.5 * (1 - f)})`;
    ctx.fill();
  }
  const base = project(cam, target.x, gy + 3, target.z);
  if (base) {
    ctx.beginPath(); ctx.arc(base.x, base.y, clamp(7 * base.scale, 3, 10), 0, Math.PI * 2);
    ctx.fillStyle = '#ffd97a'; ctx.fill();
  }
}
// Fog and darkness sit over the world but under the plane and HUD, so
// night fog cuts sight of the terrain while instruments stay lit.
export function drawWeatherOverlay(ctx, cam, env, fogScale = 1) {
  if (env.dark > 0) {
    ctx.fillStyle = `rgba(8,14,28,${env.dark * 0.48})`;
    ctx.fillRect(0, 0, cam.w, cam.h);
  }
  const fog = (env.fog || 0) * fogScale;
  if (fog > 0.02) {
    const g = ctx.createLinearGradient(0, cam.horizon - 190, 0, cam.h);
    g.addColorStop(0, `rgba(205,216,220,${fog * 0.75})`);
    g.addColorStop(0.55, `rgba(205,216,220,${fog * 0.34})`);
    g.addColorStop(1, 'rgba(205,216,220,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cam.w, cam.h);
  }
  if (env.rain > 0) drawRain(ctx, cam, env.t || 0, 4242);
}

export function drawWorld(ctx, cam, view) {
  const env = view.env;
  drawSky(ctx, cam, env, view.t);
  drawSea(ctx, cam, env, view.t);
  const islands = [...ISLANDS]
    .map((isl) => ({ isl, d: Math.hypot(isl.x - cam.x, isl.z - cam.z) }))
    .sort((a, b) => b.d - a.d);
  for (const { isl } of islands) {
    drawIsland(ctx, cam, isl, env.storm, env.dark);
    drawTown(ctx, cam, isl);
  }
  const lampScale = env.dark > 0.5 ? (view.lampRange ? 2.1 : 1.45) : 1;
  for (const rw of RUNWAYS) drawRunway(ctx, cam, rw, view.activeRunway === rw.id, lampScale);
  for (const lh of LIGHTHOUSES) drawLighthouse(ctx, cam, lh, view.t, env.storm || env.dark > 0.5);
  const activeRw = RUNWAYS.find((rw) => rw.id === view.activeRunway);
  if (activeRw) drawPapiLights(ctx, cam, view.plane, activeRw);
  const step = view.step;
  if (step && step.kind === 'drop') drawDropTarget(ctx, cam, view.t, step.dropTarget);
  if (step && step.kind === 'drop' && view.dropSight) drawDropSight(ctx, cam, view.dropSight, step.dropTarget);
  if (step && step.kind === 'ring') drawRing(ctx, cam, step.ring, 'next', view.t);
  if (step && step.kind === 'lowgate') drawLowGate(ctx, cam, step, view.t);
  if (step && step.kind === 'photo') drawPhotoPoint(ctx, cam, step.point);
  if (step && step.kind === 'pickup') drawPickupFlare(ctx, cam, step.target, view.t);
  drawPackage(ctx, cam, view.pkg);
  // Plane shadow on sea or salt, so height reads without checking numbers.
  const gy = groundHeightAt(view.plane.x, view.plane.z);
  const sp = project(cam, view.plane.x, gy + 1, view.plane.z);
  if (sp && view.plane.y - gy < 320) {
    const a = clamp(0.4 - (view.plane.y - gy) / 900, 0.08, 0.4);
    ctx.fillStyle = `rgba(10,35,40,${a})`;
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, 52 * sp.scale, 13 * sp.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
