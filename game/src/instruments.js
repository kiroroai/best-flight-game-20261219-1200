// HUD and instrument panel: big readable numbers, compass strip, lit gauges.
// Everything a pilot checks sits in the same place on every screen: sortie
// and radio top left, ALT SPD HDG top right, gauges along the bottom.
import { PALETTE, FONT, clamp, headingDeg } from './config.js';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PALETTE.panel; ctx.fill();
  ctx.strokeStyle = 'rgba(217,154,78,0.75)'; ctx.lineWidth = 2; ctx.stroke();
}
function label(ctx, text, x, y, size = 13, color = PALETTE.hudDim, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

export function drawCompassStrip(ctx, w, heading) {
  const cw = 430, x = w / 2 - cw / 2, y = 14;
  panel(ctx, x, y, cw, 46, 10);
  const deg = headingDeg(heading);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 6, y + 4, cw - 12, 38, 8); ctx.clip();
  const pxPerDeg = 3.4;
  const firstTick = Math.floor((deg - 70) / 5) * 5;
  for (let abs = firstTick; abs <= deg + 70; abs += 5) {
    const val = ((abs % 360) + 360) % 360;
    const tx = w / 2 + (abs - deg) * pxPerDeg;
    const major = val % 30 === 0;
    ctx.strokeStyle = major ? PALETTE.hudText : 'rgba(200,216,210,0.55)';
    ctx.lineWidth = major ? 2.4 : 1.4;
    ctx.beginPath(); ctx.moveTo(tx, y + 34); ctx.lineTo(tx, y + (major ? 22 : 28)); ctx.stroke();
    if (major) {
      const names = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
      label(ctx, names[val] || String(val / 10).padStart(2, '0'), tx, y + 19, names[val] ? 19 : 14,
        names[val] ? PALETTE.gold : PALETTE.hudText, 'center', 800);
    }
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 8, y + 44); ctx.lineTo(w / 2 + 8, y + 44); ctx.lineTo(w / 2, y + 32);
  ctx.closePath(); ctx.fill();
}

export function drawFlightData(ctx, w, plane) {
  const rows = [
    ['ALT', `${Math.round(plane.y * 3.281)}`, 'ft'],
    ['SPD', `${Math.round(plane.speedKt)}`, 'kt'],
    ['HDG', `${String(headingDeg(plane.heading)).padStart(3, '0')}`, 'deg'],
  ];
  const bw = 148, bh = 62, x = w - bw - 16;
  rows.forEach(([name, value, unit], i) => {
    const y = 14 + i * (bh + 9);
    panel(ctx, x, y, bw, bh, 10);
    label(ctx, name, x + 13, y + 24, 15, PALETTE.gold);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `800 34px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(value, x + bw - 38, y + 45);
    label(ctx, unit, x + bw - 10, y + 45, 14, PALETTE.hudDim, 'right');
  });
  if (plane.stalled) {
    panel(ctx, x - 6, 14 + 3 * (bh + 9), bw + 12, 44, 10);
    label(ctx, 'STALL', x + bw / 2, 14 + 3 * (bh + 9) + 30, 24, PALETTE.warn, 'center', 900);
  }
}

export function drawObjective(ctx, view) {
  panel(ctx, 16, 14, 404, 132, 12);
  label(ctx, `${view.chainName}  ·  Sortie ${view.sortieNumber} of ${view.sortieTotal}`, 32, 40, 15, PALETTE.gold);
  label(ctx, view.sortieName, 32, 66, 21, PALETTE.hudText, 'left', 800);
  label(ctx, view.objectiveText, 32, 92, 16, PALETTE.hudText, 'left', 700);
  const dist = view.distance >= 1000
    ? `${(view.distance / 1000).toFixed(view.exactRange ? 2 : 1)} km`
    : `${view.distance} m`;
  label(ctx, `Target ${dist}   Wind ${view.windLabel}`, 32, 116, 15, PALETTE.hudDim);
  label(ctx, `${view.frontName}   Scrip ${view.scrip}`, 32, 137, 15, PALETTE.hudDim);
  // Chain progress with grades, so the season reads at a glance.
  const items = view.chainProgress;
  const cy = 160;
  panel(ctx, 16, cy, 300, 24 + items.length * 26, 12);
  items.forEach((item, i) => {
    const y = cy + 32 + i * 26;
    ctx.strokeStyle = item.done ? PALETTE.good : item.current ? PALETTE.gold : 'rgba(200,216,210,0.6)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(32, y - 14, 17, 17, 4); ctx.stroke();
    if (item.done) {
      ctx.strokeStyle = PALETTE.good; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(35, y - 5); ctx.lineTo(39.5, y - 0.5); ctx.lineTo(47, y - 12);
      ctx.stroke();
    }
    label(ctx, item.label, 58, y, 15,
      item.done ? PALETTE.good : item.current ? PALETTE.gold : PALETTE.hudText,
      'left', item.current ? 800 : 600);
    if (item.grade) label(ctx, item.grade, 300, y, 16, PALETTE.gold, 'right', 900);
  });
  // Radio strip: the tower line for this moment of the sortie.
  if (view.radio) {
    const ry = cy + 24 + items.length * 26 + 10;
    panel(ctx, 16, ry, 478, 44, 10);
    label(ctx, 'RADIO', 32, ry + 28, 13, PALETTE.gold);
    label(ctx, view.radio, 92, ry + 28, 14, PALETTE.hudText, 'left', 600);
  }
  if (view.cargo !== null && view.cargo !== undefined) {
    const by = 160 + 24 + items.length * 26 + (view.radio ? 64 : 10);
    panel(ctx, 16, by, 300, 48, 10);
    label(ctx, 'BRINE JARS', 32, by + 20, 13, PALETTE.gold);
    label(ctx, `${Math.round(view.cargo)}% intact`, 300, by + 20, 15, PALETTE.hudText, 'right', 800);
    ctx.beginPath(); ctx.roundRect(32, by + 28, 268, 10, 5);
    ctx.fillStyle = 'rgba(253,246,233,0.16)'; ctx.fill();
    ctx.beginPath(); ctx.roundRect(32, by + 28, Math.max(6, 268 * clamp(view.cargo, 0, 100) / 100), 10, 5);
    ctx.fillStyle = view.cargo < 40 ? PALETTE.warn : PALETTE.good; ctx.fill();
  }
}

function gauge(ctx, cx, cy, r, title, value, min, max, unit, redFrom) {
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#10262c'; ctx.fill();
  ctx.strokeStyle = '#d99a4e'; ctx.lineWidth = 3; ctx.stroke();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  for (let i = 0; i <= 10; i++) {
    const a = a0 + (a1 - a0) * (i / 10);
    const v = min + (max - min) * (i / 10);
    ctx.strokeStyle = redFrom !== undefined && v >= redFrom ? PALETTE.warn : PALETTE.hudDim;
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
    ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
    ctx.stroke();
  }
  const frac = clamp((value - min) / (max - min), 0, 1);
  const na = a0 + (a1 - a0) * frac;
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(na) * 8, cy - Math.sin(na) * 8);
  ctx.lineTo(cx + Math.cos(na) * (r - 13), cy + Math.sin(na) * (r - 13));
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.cream; ctx.fill();
  label(ctx, title, cx, cy + r * 0.52, 13, PALETTE.hudDim, 'center');
  label(ctx, `${Math.round(value)} ${unit}`, cx, cy + r * 0.52 + 19, 15, PALETTE.hudText, 'center', 800);
}

function attitudeBall(ctx, cx, cy, r, plane) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.bank);
  const pitchPx = clamp(plane.pitch, -0.5, 0.5) * r * 1.5;
  ctx.fillStyle = '#7fb8c9';
  ctx.fillRect(-r * 1.6, -r * 1.6 + pitchPx, r * 3.2, r * 1.6);
  ctx.fillStyle = '#a8763e';
  ctx.fillRect(-r * 1.6, pitchPx, r * 3.2, r * 1.6);
  ctx.strokeStyle = '#fdf6e9'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-r * 1.6, pitchPx); ctx.lineTo(r * 1.6, pitchPx); ctx.stroke();
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#d99a4e'; ctx.lineWidth = 3; ctx.stroke();
  // Fixed aircraft symbol over the ball.
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy); ctx.lineTo(cx - r * 0.18, cy); ctx.lineTo(cx - r * 0.18, cy + 8);
  ctx.moveTo(cx + r * 0.62, cy); ctx.lineTo(cx + r * 0.18, cy); ctx.lineTo(cx + r * 0.18, cy + 8);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.gold; ctx.fill();
  label(ctx, 'ATTITUDE', cx, cy + r + 19, 13, PALETTE.hudDim, 'center');
}

function bar(ctx, x, y, w, title, value, color) {
  label(ctx, title, x, y - 6, 14, PALETTE.hudDim);
  label(ctx, `${Math.round(value)}%`, x + w, y - 6, 15, PALETTE.hudText, 'right', 800);
  ctx.beginPath(); ctx.roundRect(x, y, w, 17, 6);
  ctx.fillStyle = 'rgba(253,246,233,0.16)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(8, w * clamp(value, 0, 100) / 100), 17, 6);
  ctx.fillStyle = value < 24 ? PALETTE.warn : color; ctx.fill();
}

export function drawInstrumentPanel(ctx, w, h, plane) {
  const ph = 142, y = h - ph;
  ctx.fillStyle = 'rgba(16,38,44,0.94)';
  ctx.fillRect(0, y, w, ph);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, y, w, 3);
  const cy = y + 66;
  attitudeBall(ctx, 118, cy, 50, plane);
  gauge(ctx, 268, cy, 50, 'ALTIMETER', plane.y * 3.281, 0, 2000, 'ft');
  gauge(ctx, 418, cy, 50, 'AIRSPEED', plane.speedKt, 0, 160, 'kt', 130);
  gauge(ctx, 568, cy, 50, 'VERT SPEED', plane.vy * 196.85, -1000, 1000, 'fpm');
  bar(ctx, 668, y + 42, 218, 'FUEL', plane.fuel / (plane.fuelCap || 100) * 100, PALETTE.gold);
  bar(ctx, 668, y + 96, 218, 'HULL', plane.hull, PALETTE.good);
  // Throttle lever in its slot, knob position matches the model.
  const tx = 922, tTop = y + 24, tBot = y + 116;
  label(ctx, 'THROTTLE', tx + 26, y + 20, 13, PALETTE.hudDim, 'center');
  ctx.beginPath(); ctx.roundRect(tx, tTop, 16, tBot - tTop, 8);
  ctx.fillStyle = 'rgba(253,246,233,0.16)'; ctx.fill();
  const knobY = tBot - plane.throttle * (tBot - tTop);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(tx, knobY, 16, tBot - knobY);
  ctx.beginPath(); ctx.roundRect(tx - 13, knobY - 11, 68, 23, 8);
  ctx.fillStyle = PALETTE.brick; ctx.fill();
  ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 2; ctx.stroke();
  label(ctx, `${Math.round(plane.throttle * 100)}%`, tx + 21, knobY + 6, 15, PALETTE.hudText, 'center', 800);
  label(ctx, 'Shift / Ctrl', tx + 26, y + 136, 13, PALETTE.hudDim, 'center');
  label(ctx, 'WASD / arrows: pitch + roll', w - 16, y + 44, 16, PALETTE.hudText, 'right', 700);
  label(ctx, 'Space action   Esc hangar', w - 16, y + 72, 15, PALETTE.hudDim, 'right');
  label(ctx, 'Drag to steer   R retry   P pause', w - 16, y + 98, 15, PALETTE.hudDim, 'right');
}

// Cockpit repeater for the threshold PAPI row: same four lamps, same
// order, plus the measured slope so the approach can be flown by
// numbers when fog hides the strip.
export function drawApproachPanel(ctx, w, approach) {
  if (!approach) return;
  const bw = 252, x = w - bw - 16, y = 232;
  panel(ctx, x, y, bw, 84, 10);
  label(ctx, 'PAPI GLIDEPATH', x + 14, y + 24, 13, PALETTE.gold);
  label(ctx, approach.label, x + bw - 14, y + 24, 15,
    approach.onSlope ? PALETTE.good : PALETTE.warn, 'right', 900);
  approach.lights.forEach((white, i) => {
    const cx = x + 30 + i * 36, cy = y + 48;
    ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fillStyle = white ? '#fff8dc' : '#ff4a2e'; ctx.fill();
    ctx.strokeStyle = 'rgba(253,246,233,0.75)'; ctx.lineWidth = 2; ctx.stroke();
  });
  label(ctx, `${approach.whites}W ${4 - approach.whites}R`, x + bw - 14, y + 54, 15, PALETTE.hudText, 'right', 800);
  label(ctx, `Slope ${approach.angleDeg.toFixed(1)} deg, ideal ${approach.idealDeg.toFixed(1)}, ${approach.distanceM} m out`,
    x + 14, y + 76, 12, PALETTE.hudDim);
}
// Drop sight readout: where a sack released now would land, from the
// same package physics, so the release point is a decision not a guess.
export function drawDropSightPanel(ctx, w, sight, target) {
  if (!sight || !target) return;
  const bw = 252, x = w - bw - 16, y = 232;
  const offsetM = Math.round(Math.hypot(sight.x - target.x, sight.z - target.z));
  panel(ctx, x, y, bw, 84, 10);
  label(ctx, 'DROP SIGHT', x + 14, y + 24, 13, PALETTE.gold);
  label(ctx, offsetM <= target.r ? 'ON THE FLAG' : 'LEAD IT', x + bw - 14, y + 24, 15,
    offsetM <= target.r ? PALETTE.good : PALETTE.warn, 'right', 900);
  label(ctx, `${offsetM} m`, x + 14, y + 56, 26, PALETTE.hudText, 'left', 900);
  label(ctx, 'from the flag', x + 102, y + 56, 13, PALETTE.hudDim);
  label(ctx, `Fall ${sight.fallSeconds}s, wind drift ${sight.driftM} m if dropped now`,
    x + 14, y + 76, 12, PALETTE.hudDim);
}

export function drawToast(ctx, w, text, sub) {
  if (!text) return;
  const bw = Math.min(620, w - 80), x = w / 2 - bw / 2, y = 76;
  panel(ctx, x, y, bw, sub ? 78 : 56, 12);
  label(ctx, text, w / 2, y + 37, 24, PALETTE.hudText, 'center', 800);
  if (sub) label(ctx, sub, w / 2, y + 63, 16, PALETTE.hudDim, 'center');
}

export function drawTitleCard(ctx, w, h, mode, summary = '') {
  // Brief card over the live scene: the plane and terrain stay visible.
  const bw = 520, bh = mode === 'title' ? 336 : 270;
  const x = w - bw - 196, y = h * 0.24;
  panel(ctx, x, y, bw, bh, 16);
  if (mode === 'title') {
    label(ctx, 'SALTPOST', x + 34, y + 64, 52, PALETTE.hudText, 'left', 900);
    label(ctx, '15 sorties, 4 island chains, 3 storm fronts,', x + 36, y + 100, 20, PALETTE.gold, 'left', 800);
    label(ctx, '12 refits, 24 feats', x + 36, y + 128, 20, PALETTE.gold, 'left', 800);
    const lines = [
      'Fly the mail season over the salt islands.',
      'Rings, drops, low gates, fragile jars, night fog,',
      'photo recon, a rescue pickup, a dead engine.',
      'Earn scrip, refit the plane in the hangar,',
      'and grade every sortie S to C.',
    ];
    lines.forEach((line, i) => label(ctx, line, x + 36, y + 164 + i * 26, 16.5, PALETTE.hudText, 'left', 600));
    ctx.beginPath(); ctx.roundRect(x + 34, y + 268, 330, 46, 10);
    ctx.fillStyle = PALETTE.brick; ctx.fill();
    label(ctx, 'Press Enter for the hangar', x + 199, y + 298, 19, PALETTE.hudText, 'center', 800);
  } else {
    label(ctx, mode === 'won' ? 'Season complete' : 'Down in the salt', x + 34, y + 62, 38, PALETTE.hudText, 'left', 900);
    label(ctx, mode === 'won'
      ? 'All 15 sorties flown. The kettle is on.'
      : 'The salt pans keep what they catch. Fly it again.', x + 36, y + 100, 17, PALETTE.hudText, 'left', 600);
    if (summary) label(ctx, summary, x + 36, y + 132, 16, PALETTE.gold, 'left', 700);
    ctx.beginPath(); ctx.roundRect(x + 34, y + 176, 360, 46, 10);
    ctx.fillStyle = PALETTE.brick; ctx.fill();
    label(ctx, mode === 'won' ? 'Enter: hangar and logbook' : 'R retry sortie   Enter hangar', x + 214, y + 206, 18, PALETTE.hudText, 'center', 800);
  }
}
