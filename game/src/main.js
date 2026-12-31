// main.js — THAWLINE match engine: 4 ends, 6 stones a side, hammer, rival skip,
// and grooves that persist across the whole match so the sheet remembers.
import { makeArenas, ridgePositions } from './arenas.js';
import { GrooveField } from './groove.js';
import { stepStone, collideStones, deflectOffRidges, clamp, STONE_R } from './physics.js';
import { chooseRivalShot } from './ai.js';
import { drawGame, VIEW, SHEET, HOUSE, HACK, HOG_X, BACK_X } from './render.js';
import { ensureAudio, toggleMute, setRumble, graniteClick, scoreChime } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const arenas = makeArenas();
const params = new URLSearchParams(location.search);

const s = {
  arena: arenas[0], ridges: [], grooves: new GrooveField(SHEET),
  stones: [], trail: [], moving: null, sweeping: false,
  end: 1, score: { you: 0, rival: 0 }, hammer: 'you',
  stonesLeft: { you: 6, rival: 6 }, turn: 'you',
  phase: 'aim', aimAngle: 0, power: 420, curl: 1, chargeDir: 1,
  banner: '', bannerUntil: 0, time: 0, paused: false, aiTimer: 0, endTimer: 0,
  shotStone: null, lastShot: '',
};
let mouse = { x: HOUSE.x, y: HOUSE.y, down: false };
let keys = new Set();

function newMatch(arenaIndex) {
  s.arena = arenas[((arenaIndex % 24) + 24) % 24];
  s.ridges = ridgePositions(s.arena, SHEET);
  s.grooves.clear();
  s.end = 1; s.score = { you: 0, rival: 0 }; s.hammer = 'you';
  startEnd();
  banner(`End 1 — you hold the hammer. Melt a line worth falling into.`);
}

function startEnd() {
  s.stones = []; s.moving = null; s.trail = [];
  s.stonesLeft = { you: 6, rival: 6 };
  s.turn = s.hammer === 'you' ? 'rival' : 'you'; // hammer throws last
  s.phase = s.turn === 'you' ? 'aim' : 'aiwait';
  s.aiTimer = 1.1; s.shotStone = null;
}

function banner(text, seconds = 3.2) { s.banner = text; s.bannerUntil = s.time + seconds; }

function throwStone(team, angle, power, spin) {
  const stone = {
    x: HACK.x, y: HACK.y, vx: Math.cos(angle) * power, vy: Math.sin(angle) * power,
    spin, team, angle: 0, thrownAt: s.time,
  };
  s.stones.push(stone);
  s.moving = stone;
  s.stonesLeft[team]--;
  s.phase = 'slide';
  s.lastShot = `${team} ${Math.round(power)}`;
}

function update(dt) {
  s.time += dt;
  if (s.banner && s.time > s.bannerUntil) s.banner = '';
  for (const p of s.trail) p.life -= dt * 1.4;
  s.trail = s.trail.filter(p => p.life > 0);

  if (s.phase === 'aim') {
    s.aimAngle = clamp(Math.atan2(mouse.y - HACK.y, Math.max(60, mouse.x - HACK.x)), -0.42, 0.42);
    if (keys.has('ArrowUp')) s.aimAngle -= dt * 0.35;
    if (keys.has('ArrowDown')) s.aimAngle += dt * 0.35;
  }
  if (s.phase === 'charge') {
    s.power += s.chargeDir * dt * 380;
    if (s.power > 760) { s.power = 760; s.chargeDir = -1; }
    if (s.power < 240) { s.power = 240; s.chargeDir = 1; }
  }
  if (s.phase === 'aiwait') {
    s.aiTimer -= dt;
    if (s.aiTimer <= 0) {
      const shot = chooseRivalShot({ ...s, house: HOUSE, hack: HACK });
      s.aiSweep = shot.sweep;
      banner(`Rival skip calls the ${shot.kind}.`, 1.6);
      throwStone('rival', shot.angle, shot.power, shot.spin);
    }
  }
  if (s.phase === 'slide') {
    s.sweeping = (mouse.down || keys.has('KeyS') || keys.has('ShiftLeft')) && s.moving?.team === 'you'
      || (s.moving?.team === 'rival' && s.aiSweep && Math.hypot(s.moving.vx, s.moving.vy) < 300);
    let moving = false, hardest = 0;
    for (let sub = 0; sub < 3; sub++) {
      for (const stone of s.stones) {
        const speed = stepStone(stone, dt / 3, s.arena, s.grooves, stone === s.moving && s.sweeping);
        deflectOffRidges(stone, s.ridges);
        if (speed > 0) moving = true;
      }
      hardest = Math.max(hardest, collideStones(s.stones));
    }
    if (hardest > 40) graniteClick(hardest);
    if (s.moving && s.sweeping) {
      s.trail.push({ x: s.moving.x + 30, y: s.moving.y + (Math.random() - 0.5) * 44, life: 1 });
      s.trail.push({ x: s.moving.x + 30, y: s.moving.y + (Math.random() - 0.5) * 44, life: 0.8 });
    }
    setRumble(s.moving ? Math.hypot(s.moving.vx, s.moving.vy) : 0, s.sweeping);
    if (!moving) settleShot();
  } else setRumble(0, false);

  if (s.phase === 'endcard') {
    s.endTimer -= dt;
    if (s.endTimer <= 0) advanceEnd();
  }
  s.shotStone = shotStone();
}

function settleShot() {
  // Stones out of play leave the sheet; short of the hog line never counts.
  const before = s.stones.length;
  s.stones = s.stones.filter(st => st.x > HOG_X - 60 && st.x < BACK_X + 30 &&
    st.y > SHEET.y + 8 && st.y < SHEET.y + SHEET.h - 8);
  if (s.stones.length < before && s.moving && !s.stones.includes(s.moving)) {
    banner(s.moving.x <= HOG_X - 60 ? 'Short of the hog line — stone removed.' : 'Through the house — stone removed.', 2.2);
  }
  s.moving = null; s.sweeping = false;
  if (s.stonesLeft.you === 0 && s.stonesLeft.rival === 0) return scoreEnd();
  s.turn = s.turn === 'you' ? 'rival' : 'you';
  if (s.stonesLeft[s.turn] === 0) s.turn = s.turn === 'you' ? 'rival' : 'you';
  s.phase = s.turn === 'you' ? 'aim' : 'aiwait';
  s.aiTimer = 1.0;
  if (s.turn === 'you') banner('Your stone. Aim with the mouse, Q/E sets the curl.', 2.0);
}

function shotStone() {
  const inHouse = s.stones.filter(st => Math.hypot(st.x - HOUSE.x, st.y - HOUSE.y) < 168)
    .sort((a, b) => Math.hypot(a.x - HOUSE.x, a.y - HOUSE.y) - Math.hypot(b.x - HOUSE.x, b.y - HOUSE.y));
  return inHouse[0] || null;
}

function scoreEnd() {
  const ranked = s.stones.map(st => ({ st, d: Math.hypot(st.x - HOUSE.x, st.y - HOUSE.y) }))
    .filter(r => r.d < 168).sort((a, b) => a.d - b.d);
  let points = 0, winner = null;
  if (ranked.length) {
    winner = ranked[0].st.team;
    const bestOther = ranked.find(r => r.st.team !== winner)?.d ?? Infinity;
    points = ranked.filter(r => r.st.team === winner && r.d < bestOther).length;
    s.score[winner] += points;
    s.hammer = winner === 'you' ? 'rival' : 'you';
  }
  scoreChime(winner === 'you');
  banner(winner
    ? `End ${s.end}: ${winner === 'you' ? 'you score' : 'rival scores'} ${points}. Hammer to ${s.hammer}.`
    : `End ${s.end} blanked — hammer stays with ${s.hammer}.`, 4.2);
  s.phase = 'endcard'; s.endTimer = 3.4;
}

function advanceEnd() {
  if (s.end >= 4) {
    s.phase = 'matchend';
    banner(s.score.you === s.score.rival
      ? `Match tied ${s.score.you}–${s.score.rival}. The grooves keep the score. Press R.`
      : `${s.score.you > s.score.rival ? 'You win' : 'Rival wins'} ${s.score.you}–${s.score.rival}. Press R for a new match.`, 30);
    return;
  }
  s.end++;
  s.grooves.refreeze(0.72); // the lines of earlier ends survive, shallower
  startEnd();
  banner(`End ${s.end} — the old grooves are still in the ice.`, 3);
}

// ---- input: keyboard and mouse, as the brief asks ----
canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * VIEW.w / r.width;
  mouse.y = (e.clientY - r.top) * VIEW.h / r.height;
});
canvas.addEventListener('mousedown', () => { ensureAudio(); mouse.down = true; beginCharge(); });
window.addEventListener('mouseup', () => { mouse.down = false; releaseThrow(); });
window.addEventListener('keydown', e => {
  ensureAudio();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'Space') { e.preventDefault(); beginCharge(); }
  if (e.code === 'KeyQ') s.curl = -1;
  if (e.code === 'KeyE') s.curl = 1;
  if (e.code === 'KeyW') s.curl = 0;
  if (e.code === 'KeyR') newMatch(s.arena.index);
  if (e.code === 'KeyP') s.paused = !s.paused;
  if (e.code === 'KeyM') banner(toggleMute() ? 'Sound off.' : 'Sound on.', 1.4);
  if (e.code === 'BracketLeft') newMatch(s.arena.index - 1);
  if (e.code === 'BracketRight') newMatch(s.arena.index + 1);
});
window.addEventListener('keyup', e => {
  keys.delete(e.code);
  if (e.code === 'Space') releaseThrow();
});
function beginCharge() {
  if (s.phase === 'aim') { s.phase = 'charge'; s.power = 300; s.chargeDir = 1; }
}
function releaseThrow() {
  if (s.phase === 'charge') throwStone('you', s.aimAngle, s.power, s.curl);
}

// ---- screenshot presets: real game state, arranged for the cover ----
function preset(name) {
  newMatch(name === 'arena' ? 7 : 0);
  s.end = 3; s.score = { you: 3, rival: 2 }; s.hammer = 'you';
  s.stonesLeft = { you: 2, rival: 2 };
  const placed = [
    ['you', HOUSE.x - 18, HOUSE.y + 24], ['rival', HOUSE.x + 44, HOUSE.y - 38],
    ['you', HOUSE.x - 96, HOUSE.y - 62], ['rival', HOUSE.x - 150, HOUSE.y + 88],
    ['you', HOUSE.x - 238, HOUSE.y - 14], ['rival', HOUSE.x + 96, HOUSE.y + 66],
  ];
  for (const [team, x, y] of placed) {
    s.stones.push({ x, y, vx: 0, vy: 0, spin: 1, team, angle: x * 0.01 });
    // Melt the line each placed stone travelled, so the groove story is visible.
    for (let t = 0; t <= 1; t += 0.012) {
      const px = HACK.x + (x - HACK.x) * t;
      const py = HACK.y + (y - HACK.y) * t + Math.sin(t * Math.PI) * (team === 'you' ? -34 : 30);
      s.grooves.melt(px, py, x - HACK.x, y - HACK.y, 0.16);
    }
  }
  if (name === 'cover' || name === 'play') {
    const moving = { x: 742, y: HOUSE.y - 58, vx: 330, vy: 26, spin: 1, team: 'you', angle: 1.2 };
    s.stones.push(moving); s.moving = moving; s.phase = 'slide'; s.sweeping = true; s.turn = 'you';
    for (let i = 0; i < 26; i++) s.trail.push({ x: 742 + 26 - i * 3, y: HOUSE.y - 58 + (i % 5 - 2) * 13, life: 1 - i / 30 });
    banner('SWEEP! The groove is pulling it home.', 30);
  } else if (name === 'end') {
    s.phase = 'endcard'; s.endTimer = 30;
    banner('End 3: you score 2. Hammer to rival.', 30);
  } else {
    s.phase = 'aim'; s.power = 438;
    banner('Your stone — draw into the groove your last stone melted.', 30);
  }
  s.shotStone = shotStone();
}

newMatch(0);
const shot = params.get('shot');
if (shot) preset(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!s.paused && !shot) update(dt);
  else if (shot === 'cover' || shot === 'play') { s.time += dt; }
  drawGame(ctx, s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__thawline = {
  snapshot: () => ({
    phase: s.phase, end: s.end, score: { ...s.score }, hammer: s.hammer, turn: s.turn,
    stones: s.stones.length, stonesLeft: { ...s.stonesLeft }, power: Math.round(s.power),
    moving: s.moving ? Math.round(Math.hypot(s.moving.vx, s.moving.vy)) : 0,
    carved: s.grooves.carvedCells(), arena: s.arena.index, banner: s.banner,
  }),
};
