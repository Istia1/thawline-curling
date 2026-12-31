// render.js — the sheet from above: ice, melted groove lines, house, stones,
// sweepers with their brush trail, and the scoreboard in the sport's own spirit.
import { STONE_R } from './physics.js';

export const VIEW = { w: 1280, h: 800 };
export const SHEET = { x: 56, y: 138, w: 1168, h: 572 };
export const HOUSE = { x: 1024, y: SHEET.y + SHEET.h / 2 };
export const HACK = { x: 158, y: HOUSE.y };
export const HOG_X = 806, BACK_X = 1196;

export function drawGame(ctx, s) {
  drawBackdrop(ctx, s);
  drawSheet(ctx, s);
  drawGrooves(ctx, s);
  drawHouse(ctx, s);
  drawAim(ctx, s);
  for (const stone of s.stones) drawStone(ctx, stone, s.time);
  if (s.moving) drawSweepers(ctx, s);
  drawBrushTrail(ctx, s);
  drawScoreboard(ctx, s);
  drawBanner(ctx, s);
}

function drawBackdrop(ctx, s) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#0d2233'); g.addColorStop(1, '#071521');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 173 + 41) % VIEW.w, y = (i * 97 + 13) % 120;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#eaf6ff'; ctx.font = '800 34px Georgia, serif';
  ctx.fillText('THAWLINE', 56, 44);
  ctx.fillStyle = '#9fd8ef'; ctx.font = 'italic 600 17px Georgia, serif';
  ctx.fillText('every stone melts the line it travelled — later stones fall into the groove', 56, 78);
  ctx.textAlign = 'right'; ctx.fillStyle = '#cfe9f7'; ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(`Sheet ${s.arena.index + 1}/24 · ${s.arena.name}`, VIEW.w - 56, 44);
  ctx.fillStyle = '#7fb6cc'; ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('[ ] change sheet · R restart · P pause · M mute', VIEW.w - 56, 72);
}

function drawSheet(ctx, s) {
  const { x, y, w, h } = SHEET;
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, `hsl(${s.arena.hue} 62% 88%)`);
  g.addColorStop(0.55, `hsl(${s.arena.hue} 58% 80%)`);
  g.addColorStop(1, `hsl(${s.arena.hue} 66% 86%)`);
  roundRect(ctx, x, y, w, h, 26); ctx.fillStyle = g; ctx.fill();
  ctx.save(); roundRect(ctx, x, y, w, h, 26); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
  for (let i = 0; i < 46; i++) {
    const px = x + ((i * 269 + s.arena.seed) % w), py = y + ((i * 151 + 77) % h);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 60, py + 14); ctx.stroke();
  }
  // Lines of the sport: centre, tee, hog, back.
  ctx.strokeStyle = 'rgba(30,90,140,0.55)'; ctx.lineWidth = 3;
  line(ctx, x, HOUSE.y, x + w, HOUSE.y);
  line(ctx, HOUSE.x, y, HOUSE.x, y + h);
  ctx.strokeStyle = 'rgba(190,40,50,0.75)'; ctx.lineWidth = 6;
  line(ctx, HOG_X, y, HOG_X, y + h);
  line(ctx, BACK_X, y, BACK_X, y + h);
  ctx.fillStyle = 'rgba(30,90,140,0.8)'; ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', HOG_X, y + 18);
  ctx.fillText('BACK LINE', BACK_X - 34, y + 18);
  // Hacks.
  ctx.fillStyle = '#274b63';
  roundRect(ctx, HACK.x - 26, HACK.y - 30, 12, 22, 4); ctx.fill();
  roundRect(ctx, HACK.x - 26, HACK.y + 8, 12, 22, 4); ctx.fill();
  // Ridges.
  for (const r of s.ridges) {
    const rg = ctx.createRadialGradient(r.x - 8, r.y - 8, 4, r.x, r.y, r.r);
    rg.addColorStop(0, 'rgba(255,255,255,0.95)'); rg.addColorStop(1, 'rgba(150,200,230,0.25)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 1.7, r.r * 0.42, 0.3, 0, 7); ctx.fill();
  }
  ctx.restore();
  roundRect(ctx, x, y, w, h, 26); ctx.strokeStyle = '#3d7ea6'; ctx.lineWidth = 4; ctx.stroke();
}

function drawGrooves(ctx, s) {
  const f = s.grooves;
  ctx.save(); roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 26); ctx.clip();
  for (let r = 0; r < f.rows; r++) for (let c = 0; c < f.cols; c++) {
    const d = f.depth[r * f.cols + c];
    if (d <= 0.05) continue;
    const x = SHEET.x + c * f.cell + f.cell / 2, y = SHEET.y + r * f.cell + f.cell / 2;
    ctx.strokeStyle = `rgba(24,110,170,${Math.min(0.75, d * 0.55)})`;
    ctx.lineWidth = 3 + Math.min(7, d * 6); ctx.lineCap = 'round';
    const dx = f.dirX[r * f.cols + c], dy = f.dirY[r * f.cols + c];
    ctx.beginPath(); ctx.moveTo(x - dx * 13, y - dy * 13); ctx.lineTo(x + dx * 13, y + dy * 13); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.5, d * 0.35)})`; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x - dx * 9, y - dy * 9 - 2); ctx.lineTo(x + dx * 9, y + dy * 9 - 2); ctx.stroke();
  }
  ctx.restore();
}

function drawHouse(ctx, s) {
  const rings = [[152, '#2f6fb4'], [104, '#f4f9fc'], [58, '#c63b47'], [19, '#f4f9fc']];
  for (const [r, color] of rings) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,90,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#c63b47'; ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 5, 0, 7); ctx.fill();
  if (s.shotStone) {
    ctx.strokeStyle = 'rgba(255,190,40,0.95)'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(s.shotStone.x, s.shotStone.y, STONE_R + 7, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  }
}

function drawAim(ctx, s) {
  if (s.phase !== 'aim' && s.phase !== 'charge') return;
  const a = s.aimAngle, len = 150 + s.power * 0.55;
  ctx.strokeStyle = 'rgba(20,80,130,0.75)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(HACK.x, HACK.y);
  ctx.quadraticCurveTo(HACK.x + Math.cos(a) * len * 0.6, HACK.y + Math.sin(a) * len * 0.6 - s.curl * 26,
    HACK.x + Math.cos(a) * len, HACK.y + Math.sin(a) * len - s.curl * 52);
  ctx.stroke(); ctx.setLineDash([]);
  drawStone(ctx, { x: HACK.x, y: HACK.y, team: 'you', angle: s.time * 0.6 }, s.time);
  // Weight meter: draw / take-out zones in the skip's language.
  const mx = 56, my = VIEW.h - 58, mw = 520;
  ctx.fillStyle = 'rgba(8,30,48,0.85)'; roundRect(ctx, mx - 10, my - 30, mw + 20, 62, 12); ctx.fill();
  ctx.fillStyle = '#dcefff'; ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`WEIGHT  ${weightName(s.power)}   ·   CURL ${s.curl < 0 ? '◀ in-turn' : s.curl > 0 ? 'out-turn ▶' : 'straight'} (Q/E)`, mx, my - 14);
  const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#57b6e8'); grad.addColorStop(0.62, '#ffd34d'); grad.addColorStop(1, '#e05252');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, mx, my, mw, 14, 7); ctx.fill();
  ctx.fillStyle = grad; roundRect(ctx, mx, my, mw * Math.min(1, s.power / 760), 14, 7); ctx.fill();
  ctx.fillStyle = '#bfe6f7'; ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Mouse aims · hold SPACE / mouse for weight, release to throw', mx + mw + 28, my - 6);
}

export function weightName(power) {
  if (power < 330) return 'guard weight';
  if (power < 455) return 'draw weight';
  if (power < 545) return 'hit weight';
  return 'peel weight';
}

function drawStone(ctx, stone, time) {
  ctx.fillStyle = 'rgba(20,50,80,0.28)';
  ctx.beginPath(); ctx.ellipse(stone.x + 4, stone.y + 6, STONE_R, STONE_R * 0.82, 0, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(stone.x - 6, stone.y - 7, 3, stone.x, stone.y, STONE_R);
  g.addColorStop(0, '#8d99a4'); g.addColorStop(0.7, '#59636c'); g.addColorStop(1, '#39424a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(240,250,255,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, STONE_R - 3.5, 0, 7); ctx.stroke();
  ctx.fillStyle = stone.team === 'you' ? '#e8b93c' : '#c63b47';
  ctx.beginPath(); ctx.arc(stone.x, stone.y, 9.5, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(stone.x, stone.y); ctx.rotate(stone.angle || 0);
  ctx.strokeStyle = '#26313a'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-7, 0); ctx.quadraticCurveTo(0, -6, 8, 0); ctx.stroke();
  ctx.restore();
}

function drawSweepers(ctx, s) {
  const m = s.moving, speed = Math.hypot(m.vx, m.vy);
  if (speed < 6) return;
  const dx = m.vx / speed, dy = m.vy / speed;
  for (const side of [-1, 1]) {
    const bx = m.x + dx * 42 - dy * side * 40, by = m.y + dy * 42 + dx * side * 40;
    const scrub = s.sweeping ? Math.sin(s.time * 26 + side) * 9 : Math.sin(s.time * 7 + side) * 3;
    // Brush head + handle.
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx + scrub, by); ctx.lineTo(bx - dx * 44 + scrub * 0.4, by - dy * 44 - side * 12); ctx.stroke();
    ctx.fillStyle = s.sweeping ? '#ffd34d' : '#e8eef2';
    roundRect(ctx, bx + scrub - 17, by - 6, 34, 12, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(90,140,180,0.8)'; ctx.lineWidth = 1.5;
    for (let i = -14; i <= 14; i += 5) { ctx.beginPath(); ctx.moveTo(bx + scrub + i, by + 6); ctx.lineTo(bx + scrub + i, by + 11); ctx.stroke(); }
    // Sweeper figure.
    const fx = bx - dx * 58, fy = by - dy * 58 - side * 16;
    ctx.fillStyle = m.team === 'you' ? '#e8b93c' : '#c63b47';
    ctx.beginPath(); ctx.arc(fx, fy, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(fx, fy - 13, 7, 0, 7); ctx.fill();
    ctx.fillStyle = m.team === 'you' ? '#8a6a14' : '#7c2430';
    ctx.beginPath(); ctx.arc(fx, fy - 16, 7, Math.PI, 0); ctx.fill();
  }
}

function drawBrushTrail(ctx, s) {
  for (const p of s.trail) {
    ctx.fillStyle = `rgba(255,255,255,${p.life * 0.55})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3 + (1 - p.life) * 7, 0, 7); ctx.fill();
  }
}

function drawScoreboard(ctx, s) {
  const x = VIEW.w - 56, y = VIEW.h - 92;
  ctx.fillStyle = 'rgba(8,30,48,0.88)'; roundRect(ctx, x - 430, y - 8, 430, 78, 12); ctx.fill();
  ctx.textAlign = 'left'; ctx.fillStyle = '#dcefff'; ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(`END ${s.end}/4`, x - 412, y + 16);
  ctx.fillStyle = '#ffd34d';
  ctx.fillText(`HAMMER ${s.hammer === 'you' ? 'YOU' : 'RIVAL'}`, x - 300, y + 16);
  ctx.fillStyle = '#eaf6ff'; ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText(`YOU ${s.score.you} — ${s.score.rival} RIVAL`, x - 412, y + 48);
  ctx.font = '600 14px system-ui, sans-serif'; ctx.fillStyle = '#9fd8ef';
  ctx.fillText(`left you ${s.stonesLeft.you} · rival ${s.stonesLeft.rival}`, x - 150, y + 48);
  ctx.fillStyle = '#7fb6cc'; ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`groove cells carved ${s.grooves.carvedCells()} / 5,184`, x - 412, y + 68);
}

function drawBanner(ctx, s) {
  if (!s.banner) return;
  ctx.fillStyle = 'rgba(6,24,40,0.82)';
  const w = Math.max(420, s.banner.length * 11.5);
  roundRect(ctx, VIEW.w / 2 - w / 2, 104, w, 44, 12); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.font = '800 20px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(s.banner, VIEW.w / 2, 127);
}

function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
