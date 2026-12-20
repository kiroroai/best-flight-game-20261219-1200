// Hangar screens: route map with the fifteen sorties, the refit bench,
// the logbook of grades and feats, and the sortie debrief. Drawn over
// the live dawn scene. Every row registers a click rectangle, and the
// same selection moves with arrow keys, so mouse and keyboard agree.
import { PALETTE, FONT, clamp } from './config.js';
import { ISLANDS } from './terrain.js';
import { SORTIES, CHAINS, FRONTS } from './sorties.js';
import { REFITS, paramsSummary } from './refits.js';
import { FEATS } from './feats.js';
import { isUnlocked, seasonSummary } from './campaign.js';
import { stepTarget } from './missions.js';

function panel(ctx, x, y, w, h, r = 14, fill = 'rgba(16,38,44,0.94)') {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(217,154,78,0.75)'; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, value, x, y, size = 15, color = PALETTE.hudText, align = 'left', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}
const CHAIN_COLORS = { dawn: '#e8b13c', west: '#7fb8ad', east: '#e4572e', north: '#bfe3da' };

export function drawRouteMap(ctx, x, y, w, h, campaign, selected) {
  panel(ctx, x, y, w, h, 14, 'rgba(13,63,69,0.92)');
  text(ctx, 'Salt archipelago', x + 18, y + 30, 17, PALETTE.gold, 'left', 800);
  const px = (wx) => x + 26 + ((wx + 2150) / 4300) * (w - 52);
  const pz = (wz) => y + h - 24 - ((wz + 1050) / 5400) * (h - 76);
  // Route lines join each chain in sortie order.
  for (const chain of CHAINS) {
    const stops = SORTIES.filter((s) => s.chain === chain.id);
    ctx.strokeStyle = CHAIN_COLORS[chain.id];
    ctx.globalAlpha = 0.55; ctx.lineWidth = 2; ctx.setLineDash([5, 6]);
    ctx.beginPath();
    stops.forEach((s, i) => {
      const target = stepTarget(s.steps[s.steps.length - 1]);
      if (i === 0) ctx.moveTo(px(0), pz(0));
      ctx.lineTo(px(target.x), pz(target.z));
    });
    ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  for (const isl of ISLANDS) {
    const cx = px(isl.x), cy = pz(isl.z);
    const r = clamp(isl.r * (w / 4300), 7, 30);
    ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f0dcba'; ctx.fill();
    ctx.strokeStyle = 'rgba(122,84,48,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.55, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fdf6e9'; ctx.fill();
    text(ctx, isl.name, cx, cy - r * 0.62 - 4, 11, PALETTE.hudText, 'center', 700);
  }
  const sel = SORTIES[selected];
  const last = stepTarget(sel.steps[sel.steps.length - 1]);
  if (last) {
    const cx = px(last.x), cy = pz(last.z);
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.stroke();
    text(ctx, `${selected + 1}`, cx, cy + 5, 15, PALETTE.gold, 'center', 900);
  }
  CHAINS.forEach((chain, i) => {
    const lx = x + 18 + (i % 2) * (w / 2 - 8);
    const ly = y + h - 34 + Math.floor(i / 2) * 20;
    ctx.fillStyle = CHAIN_COLORS[chain.id];
    ctx.fillRect(lx, ly - 10, 14, 5);
    text(ctx, chain.name, lx + 20, ly, 12, PALETTE.hudDim, 'left', 700);
  });
}

function drawSortieList(ctx, game, x, y, w) {
  const { campaign } = game;
  SORTIES.forEach((sortie, i) => {
    const ry = y + i * 30;
    const unlocked = isUnlocked(campaign, i);
    const grade = campaign.grades[sortie.id];
    if (i === game.selected) {
      ctx.beginPath(); ctx.roundRect(x, ry, w, 27, 8);
      ctx.fillStyle = 'rgba(179,64,42,0.85)'; ctx.fill();
      ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2; ctx.stroke();
    }
    game.clickRects.push({ x, y: ry, w, h: 27, action: 'sortie', index: i });
    const chain = CHAINS.find((c) => c.id === sortie.chain);
    text(ctx, `${i + 1}`, x + 12, ry + 19, 14, PALETTE.gold, 'left', 900);
    text(ctx, sortie.name, x + 42, ry + 19, 14.5,
      unlocked ? PALETTE.hudText : 'rgba(200,216,210,0.45)', 'left', 800);
    text(ctx, chain.name, x + 330, ry + 19, 12.5, CHAIN_COLORS[sortie.chain], 'left', 700);
    text(ctx, FRONTS[sortie.front].name, x + 452, ry + 19, 12.5, PALETTE.hudDim, 'left', 600);
    text(ctx, grade ? grade.grade : unlocked ? `${sortie.reward} scrip` : 'locked',
      x + w - 14, ry + 19, 14, grade ? PALETTE.gold : PALETTE.hudDim, 'right', 900);
  });
}

function drawRefitBench(ctx, game, x, y, w) {
  const { campaign } = game;
  const colW = (w - 24) / 3;
  REFITS.forEach((refit, i) => {
    const cx = x + (i % 3) * (colW + 12);
    const cy = y + Math.floor(i / 3) * 104;
    const owned = campaign.refits.includes(refit.id);
    const afford = campaign.scrip >= refit.cost;
    panel(ctx, cx, cy, colW, 94, 12,
      i === game.selected ? 'rgba(90,44,30,0.95)' : 'rgba(18,42,47,0.92)');
    if (i === game.selected) {
      ctx.beginPath(); ctx.roundRect(cx, cy, colW, 94, 12);
      ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; ctx.stroke();
    }
    game.clickRects.push({ x: cx, y: cy, w: colW, h: 94, action: 'refit', index: i });
    text(ctx, refit.name, cx + 16, cy + 30, 17, PALETTE.hudText, 'left', 800);
    text(ctx, refit.effect, cx + 16, cy + 55, 13.5, PALETTE.hudDim, 'left', 600);
    text(ctx, owned ? 'FITTED' : `${refit.cost} scrip`,
      cx + 16, cy + 80, 15, owned ? PALETTE.good : afford ? PALETTE.gold : PALETTE.warn, 'left', 900);
  });
  text(ctx, `Plane now: ${paramsSummary(game.params).join('   ')}`,
    x, y + 4 * 104 + 26, 15, PALETTE.hudText, 'left', 700);
}

function drawLogbook(ctx, game, x, y, w) {
  const { campaign } = game;
  text(ctx, 'Sortie grades', x, y + 4, 17, PALETTE.gold, 'left', 800);
  SORTIES.forEach((sortie, i) => {
    const ry = y + 14 + i * 29;
    const grade = campaign.grades[sortie.id];
    text(ctx, `${i + 1}. ${sortie.name}`, x, ry + 18, 13.5,
      grade ? PALETTE.hudText : 'rgba(200,216,210,0.5)', 'left', 700);
    text(ctx, grade ? `${grade.grade}  ${grade.score} pts  ${grade.time}s` : 'not flown',
      x + 430, ry + 18, 13.5, grade ? PALETTE.gold : PALETTE.hudDim, 'right', 800);
  });
  const fx = x + 470;
  text(ctx, `Feats ${campaign.feats.length} of ${FEATS.length}`, fx, y + 4, 17, PALETTE.gold, 'left', 800);
  FEATS.forEach((feat, i) => {
    const col = Math.floor(i / 12);
    const row = i % 12;
    const cx = fx + col * ((w - 470) / 2);
    const cy = y + 14 + row * 36;
    const done = campaign.feats.includes(feat.id);
    ctx.strokeStyle = done ? PALETTE.good : 'rgba(200,216,210,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(cx, cy + 4, 16, 16, 4); ctx.stroke();
    if (done) {
      ctx.strokeStyle = PALETTE.good; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 3, cy + 12); ctx.lineTo(cx + 7, cy + 16); ctx.lineTo(cx + 14, cy + 6);
      ctx.stroke();
    }
    text(ctx, feat.name, cx + 24, cy + 17, 14, done ? PALETTE.good : PALETTE.hudText, 'left', 800);
    text(ctx, feat.how, cx + 24, cy + 34, 11.5, PALETTE.hudDim, 'left', 600);
  });
}

export function drawHangar(ctx, w, h, game) {
  game.clickRects = [];
  const summary = seasonSummary(game.campaign);
  panel(ctx, 24, 18, w - 48, h - 36, 18, 'rgba(14,36,42,0.96)');
  text(ctx, 'SALTPOST HANGAR', 52, 64, 32, PALETTE.hudText, 'left', 900);
  text(ctx, `${SORTIES.length} sorties, 4 island chains, 3 storm fronts, ${REFITS.length} refits, ${FEATS.length} feats`,
    52, 92, 16, PALETTE.gold, 'left', 800);
  text(ctx, `Scrip ${game.campaign.scrip}`, w - 52, 58, 24, PALETTE.gold, 'right', 900);
  text(ctx, `Season ${summary.done}/${summary.of} flown   Score ${summary.totalScore}   Feats ${summary.feats}/${FEATS.length}`,
    w - 52, 86, 15, PALETTE.hudDim, 'right', 700);
  const tabs = [['routes', '1 Routes'], ['refits', '2 Refit bench'], ['logbook', '3 Logbook']];
  tabs.forEach(([id, label], i) => {
    const tx = 52 + i * 196;
    ctx.beginPath(); ctx.roundRect(tx, 108, 182, 40, 10);
    ctx.fillStyle = game.tab === id ? PALETTE.brick : 'rgba(253,246,233,0.1)';
    ctx.fill();
    if (game.tab === id) { ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2; ctx.stroke(); }
    text(ctx, label, tx + 91, 134, 16, PALETTE.hudText, 'center', 800);
    game.clickRects.push({ x: tx, y: 108, w: 182, h: 40, action: 'tab', index: i });
  });
  if (game.tab === 'routes') {
    drawRouteMap(ctx, 52, 164, 430, h - 280, game.campaign, game.selected);
    drawSortieList(ctx, game, 506, 164, w - 506 - 52);
    const sortie = SORTIES[game.selected];
    const unlocked = isUnlocked(game.campaign, game.selected);
    text(ctx, sortie.brief, 52, h - 84, 16, PALETTE.hudText, 'left', 700);
    text(ctx, `Par ${sortie.par}s   Reward ${sortie.reward} scrip   ${FRONTS[sortie.front].note}`,
      52, h - 58, 14.5, PALETTE.hudDim, 'left', 600);
    ctx.beginPath(); ctx.roundRect(w - 312, h - 102, 260, 48, 10);
    ctx.fillStyle = unlocked ? PALETTE.brick : 'rgba(120,120,120,0.5)'; ctx.fill();
    text(ctx, unlocked ? 'Enter: fly this sortie' : 'Finish the sortie before',
      w - 182, h - 71, 17, PALETTE.hudText, 'center', 800);
    game.clickRects.push({ x: w - 312, y: h - 102, w: 260, h: 48, action: 'fly', index: game.selected });
  } else if (game.tab === 'refits') {
    drawRefitBench(ctx, game, 52, 164, w - 104);
    text(ctx, 'Arrows choose, Enter buys and fits. Every refit changes the flight model.',
      52, h - 58, 15, PALETTE.hudDim, 'left', 600);
  } else {
    drawLogbook(ctx, game, 52, 164, w - 104);
    text(ctx, 'Grades come from time against par, hull kept, and precision.',
      52, h - 58, 15, PALETTE.hudDim, 'left', 600);
  }
  if (game.hangarNote) {
    text(ctx, game.hangarNote, w / 2, h - 30, 15, PALETTE.gold, 'center', 800);
  }
}

export function drawDebrief(ctx, w, h, game) {
  const d = game.debrief;
  if (!d) return;
  const bw = 560, bh = 430;
  const x = w / 2 - bw / 2, y = h / 2 - bh / 2 - 30;
  panel(ctx, x, y, bw, bh, 18, 'rgba(14,36,42,0.97)');
  text(ctx, d.sortie.name, x + 36, y + 52, 26, PALETTE.hudText, 'left', 900);
  text(ctx, d.sortie.brief, x + 36, y + 80, 14.5, PALETTE.hudDim, 'left', 600);
  text(ctx, d.grade, x + bw - 70, y + 96, 84, PALETTE.gold, 'center', 900);
  const rows = [
    ['Time', `${Math.round(d.elapsed)}s (par ${d.sortie.par}s)`, `+${d.timeBonus}`],
    ['Hull kept', `${Math.round(d.hullKept)}%`, `+${d.hullBonus}`],
    ['Precision', 'rings, drops, gates, photos', `+${d.precision}`],
  ];
  if (d.sortie.fragile) rows.push(['Brine jars', `${Math.round(d.cargo)}% intact`, `+${d.cargoBonus}`]);
  rows.forEach(([name, detail, points], i) => {
    const ry = y + 128 + i * 40;
    text(ctx, name, x + 36, ry, 17, PALETTE.hudText, 'left', 800);
    text(ctx, detail, x + 190, ry, 15, PALETTE.hudDim, 'left', 600);
    text(ctx, points, x + bw - 120, ry, 17, PALETTE.gold, 'right', 900);
  });
  const sy = y + 128 + rows.length * 40 + 8;
  text(ctx, `Score ${d.score}`, x + 36, sy, 20, PALETTE.hudText, 'left', 900);
  text(ctx, `Scrip earned ${d.scripEarned}   Balance ${game.campaign.scrip}`,
    x + 36, sy + 32, 16, PALETTE.gold, 'left', 800);
  if (d.freshFeats.length) {
    text(ctx, `Feat earned: ${d.freshFeats.map((f) => f.name).join(', ')}`,
      x + 36, sy + 62, 15, PALETTE.good, 'left', 800);
  }
  ctx.beginPath(); ctx.roundRect(x + 36, y + bh - 66, 330, 46, 10);
  ctx.fillStyle = PALETTE.brick; ctx.fill();
  text(ctx, 'Enter: back to the hangar', x + 201, y + bh - 36, 17, PALETTE.hudText, 'center', 800);
  game.clickRects = [{ x: x + 36, y: y + bh - 66, w: 330, h: 46, action: 'hangar', index: 0 }];
}
