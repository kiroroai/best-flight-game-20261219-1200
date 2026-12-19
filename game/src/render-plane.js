// The Saltpost plane: a high wing mail plane drawn big in chase view.
// Brick red and cream, built from layered shapes so it reads as one aircraft.
import { PALETTE, clamp } from './config.js';

function shape(ctx, pts, fill, stroke) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.4; ctx.stroke(); }
}

export function drawPlane(ctx, view) {
  const { w, h, plane, t } = view;
  const bob = view.frozen ? 0 : Math.sin(t * 2.1) * 3;
  const cx = w * 0.415 - plane.bank * 46;
  const cy = h * 0.565 - plane.pitch * 120 + bob;
  const s = Math.min(w, h) / 720 * 1.06;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.55);
  ctx.scale(s, s);

  // Exhaust puffs trailing from the cowl.
  if (plane.throttle > 0.08 && !view.frozen) {
    for (let i = 0; i < 5; i++) {
      const f = ((t * 1.7 + i / 5) % 1);
      ctx.fillStyle = `rgba(253,240,224,${0.34 * (1 - f)})`;
      ctx.beginPath();
      ctx.ellipse(58 + f * 30, -58 + f * 150, 9 + f * 22, 7 + f * 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Main high wing, cream with brick tips and a mail stripe.
  shape(ctx, [[-308, -86], [-96, -118], [118, -122], [322, -96], [300, -52], [96, -66], [-92, -62], [-282, -44]],
    PALETTE.cream, 'rgba(90,50,30,0.45)');
  shape(ctx, [[-308, -86], [-218, -99], [-210, -54], [-282, -44]], PALETTE.brick);
  shape(ctx, [[322, -96], [232, -108], [226, -62], [300, -52]], PALETTE.brick);
  shape(ctx, [[-96, -118], [118, -122], [112, -104], [-90, -100]], PALETTE.brick);
  ctx.strokeStyle = 'rgba(90,50,30,0.35)'; ctx.lineWidth = 2;
  for (const x of [-180, -120, 150, 205]) {
    ctx.beginPath(); ctx.moveTo(x, -104 + Math.abs(x) * 0.05); ctx.lineTo(x + 8, -58); ctx.stroke();
  }
  ctx.fillStyle = PALETTE.brickDeep;
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.save();
  ctx.transform(1, 0, -0.06, 0.72, 0, 0);
  ctx.fillText('SALT', -148, -104);
  ctx.fillText('POST', 158, -108);
  ctx.restore();
  // Navigation lights on the wingtips.
  for (const [x, col] of [[-302, '#e4572e'], [316, '#7fc97f']]) {
    ctx.beginPath(); ctx.arc(x, -66, 7, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ctx.beginPath(); ctx.arc(x, -66, 13, 0, Math.PI * 2);
    ctx.fillStyle = col + '44'; ctx.fill();
  }

  // Wing struts down to the fuselage.
  ctx.strokeStyle = PALETTE.brickDeep; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const sx of [-150, 165]) {
    ctx.beginPath(); ctx.moveTo(sx, -62); ctx.lineTo(sx > 0 ? 34 : -30, 26); ctx.stroke();
  }

  // Fuselage: tail low and near, nose up and away.
  const body = ctx.createLinearGradient(-60, 0, 70, 0);
  body.addColorStop(0, '#93331f'); body.addColorStop(0.42, PALETTE.brick);
  body.addColorStop(0.72, '#c94f33'); body.addColorStop(1, '#7e2b1a');
  ctx.beginPath();
  ctx.moveTo(-16, 148);
  ctx.bezierCurveTo(-52, 96, -58, 30, -50, -34);
  ctx.bezierCurveTo(-44, -84, -22, -112, 8, -118);
  ctx.bezierCurveTo(40, -112, 56, -82, 54, -30);
  ctx.bezierCurveTo(52, 34, 38, 98, 16, 148);
  ctx.bezierCurveTo(4, 160, -6, 160, -16, 148);
  ctx.closePath();
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = 'rgba(70,32,20,0.55)'; ctx.lineWidth = 2.6; ctx.stroke();
  // Cream cheatline and cabin windows.
  ctx.beginPath();
  ctx.moveTo(-50, 6); ctx.bezierCurveTo(-18, -8, 24, -8, 53, 2);
  ctx.lineTo(50, 26); ctx.bezierCurveTo(20, 15, -20, 15, -48, 28);
  ctx.closePath();
  ctx.fillStyle = PALETTE.cream; ctx.fill();
  for (let i = 0; i < 4; i++) {
    const x = -34 + i * 21, y = -44 + Math.abs(i - 1.5) * 3;
    ctx.fillStyle = '#bfe0e2';
    ctx.beginPath();
    ctx.roundRect(x, y, 15, 19, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(34,51,58,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(x + 3, y + 3, 4, 12);
  }
  // Windshield under the wing leading edge.
  shape(ctx, [[-30, -78], [34, -80], [42, -56], [-38, -54]], '#9fcdd2', 'rgba(34,51,58,0.8)');
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  shape(ctx, [[-24, -76], [-6, -77], [-14, -58], [-30, -57]], 'rgba(255,255,255,0.55)');
  // Mail sack bulge behind the cabin.
  ctx.fillStyle = '#a8763e';
  ctx.beginPath(); ctx.ellipse(2, 62, 30, 38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6d4a24'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath(); ctx.roundRect(-19, 44, 42, 27, 4); ctx.fill();
  ctx.strokeStyle = PALETTE.brick; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-19, 46); ctx.lineTo(2, 62); ctx.lineTo(23, 46);
  ctx.stroke();

  // Tailplane and fin with the envelope mark.
  shape(ctx, [[-128, 128], [-20, 112], [24, 112], [132, 130], [118, 152], [18, 140], [-24, 140], [-112, 150]],
    PALETTE.cream, 'rgba(90,50,30,0.45)');
  shape(ctx, [[-128, 128], [-84, 121], [-80, 144], [-112, 150]], PALETTE.brick);
  shape(ctx, [[132, 130], [88, 122], [84, 145], [118, 152]], PALETTE.brick);
  shape(ctx, [[-8, 150], [-4, 66], [16, 40], [30, 66], [24, 150]], PALETTE.brick, 'rgba(70,32,20,0.5)');
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath(); ctx.roundRect(-3, 82, 26, 18, 3); ctx.fill();
  ctx.strokeStyle = PALETTE.brickDeep; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-3, 84); ctx.lineTo(10, 95); ctx.lineTo(23, 84); ctx.stroke();

  // Fixed gear with spatted wheels, down for every landing.
  ctx.strokeStyle = '#3c4a4d'; ctx.lineWidth = 8;
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sx * 30, 44); ctx.lineTo(sx * 86, 118); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx * 8, 78); ctx.lineTo(sx * 86, 118); ctx.stroke();
  }
  for (const sx of [-1, 1]) {
    ctx.fillStyle = PALETTE.brick;
    ctx.beginPath(); ctx.ellipse(sx * 92, 128, 17, 30, sx * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22333a';
    ctx.beginPath(); ctx.ellipse(sx * 92, 146, 15, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath(); ctx.arc(sx * 92, 146, 6, 0, Math.PI * 2); ctx.fill();
  }

  // Propeller: blurred disc, two blades, spinner. Speed sets the blur.
  const blur = clamp(plane.throttle, 0.12, 1);
  ctx.save();
  ctx.translate(6, -124);
  ctx.fillStyle = `rgba(60,48,40,${0.16 + blur * 0.2})`;
  ctx.beginPath(); ctx.ellipse(0, 0, 118, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(60,48,40,${0.35 + blur * 0.3})`;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 118, 30, 0, 0, Math.PI * 2); ctx.stroke();
  const a = plane.propAngle;
  ctx.rotate(Math.sin(a) * 0.24);
  for (const dir of [-1, 1]) {
    shape(ctx, [[dir * 8, -7], [dir * 112, -13], [dir * 118, 0], [dir * 110, 12], [dir * 8, 8]],
      'rgba(74,52,36,0.92)');
    shape(ctx, [[dir * 96, -12], [dir * 112, -13], [dir * 118, 0], [dir * 108, 11], [dir * 96, 10]],
      PALETTE.gold);
  }
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brickDeep; ctx.fill();
  ctx.beginPath(); ctx.arc(-4, -5, 5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,240,214,0.8)'; ctx.fill();
  ctx.restore();

  ctx.restore();
}
