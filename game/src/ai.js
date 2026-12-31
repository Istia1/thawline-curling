// ai.js — the rival skip: reads the house, picks draw / take-out / guard, and
// deliberately plays into grooves your stones melted when they help.
import { STONE_R } from './physics.js';

export function chooseRivalShot(state) {
  const { stones, house, hack, arena, grooves, end, stonesLeft } = state;
  const mine = stones.filter(s => s.team === 'rival');
  const yours = stones.filter(s => s.team === 'you' && dist(s, house) < 190);
  const shot = yours.sort((a, b) => dist(a, house) - dist(b, house))[0];
  const lastStone = stonesLeft.rival === 1;
  let kind = 'draw', target = { x: house.x + rand(-26, 26), y: house.y + rand(-26, 26) };

  if (shot && dist(shot, house) < 120 && (lastStone || Math.random() < 0.72)) {
    kind = 'takeout';
    target = { x: shot.x, y: shot.y };
  } else if (!shot && mine.length && end > 1 && Math.random() < 0.4) {
    kind = 'guard';
    target = { x: house.x - 215, y: house.y + rand(-60, 60) };
  }

  // Aim point: compensate for curl, and lean on an existing groove if one runs our way.
  const spin = target.y >= house.y ? -1 : 1;
  let aimY = target.y - spin * 34;
  const groove = grooves.sample((hack.x + target.x) / 2, (hack.y + target.y) / 2);
  if (groove && groove.depth > 0.25 && groove.dx > 0.6) aimY = target.y - spin * 16;

  const distance = Math.hypot(target.x - hack.x, target.y - hack.y);
  const stopAt = kind === 'takeout' ? distance + 150 : distance;
  const power = Math.sqrt(2 * arena.friction * stopAt) * rand(0.985, 1.02) * (groove && groove.depth > 0.25 ? 0.955 : 1);
  const angle = Math.atan2(aimY - hack.y, target.x - hack.x) + rand(-0.004, 0.004);
  return { kind, angle, power, spin, sweep: kind === 'draw' && Math.random() < 0.6 };
}

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function rand(lo, hi) { return lo + Math.random() * (hi - lo); }
export { STONE_R };
