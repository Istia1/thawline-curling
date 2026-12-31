// physics.js — stone slide, curl, groove steering, ridge deflection, collisions.
export const STONE_R = 16;

export function stepStone(stone, dt, arena, grooves, sweeping) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed <= 0) return 0;
  const dx = stone.vx / speed, dy = stone.vy / speed;

  // The groove steers: pull velocity toward the melted line's direction.
  const groove = grooves.sample(stone.x, stone.y);
  let friction = arena.friction;
  if (groove) {
    const along = dx * groove.dx + dy * groove.dy;
    if (along > 0.25) {
      const pull = Math.min(1, groove.depth) * 34 * dt;
      stone.vx += (groove.dx * speed - stone.vx) * Math.min(1, pull / Math.max(speed, 1));
      stone.vy += (groove.dy * speed - stone.vy) * Math.min(1, pull / Math.max(speed, 1));
      friction *= 1 - Math.min(0.26, groove.depth * 0.2);
    }
  }

  // Curl: lateral bend that grows as the stone slows; sweeping holds the line.
  const curlAccel = stone.spin * 26 * arena.curl * Math.min(1, 190 / Math.max(speed, 60));
  const sweepHold = sweeping ? 0.35 : 1;
  stone.vx += -dy * curlAccel * sweepHold * dt;
  stone.vy += dx * curlAccel * sweepHold * dt;

  // Friction, eased by sweeping (the brush warms the ice ahead of the stone).
  if (sweeping) friction *= 0.72;
  const ns = Math.hypot(stone.vx, stone.vy);
  const slowed = Math.max(0, ns - friction * dt);
  if (slowed <= 4) { stone.vx = 0; stone.vy = 0; }
  else { stone.vx *= slowed / ns; stone.vy *= slowed / ns; }

  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.angle += stone.spin * dt * 1.7 + speed * dt * 0.004;

  // The stone melts its own line into the sheet as it travels.
  grooves.melt(stone.x, stone.y, stone.vx, stone.vy,
    dt * arena.melt * 6.5 * (sweeping ? 1.9 : 1) * Math.min(1, speed / 240));
  return Math.hypot(stone.vx, stone.vy);
}

export function deflectOffRidges(stone, ridges) {
  for (const ridge of ridges) {
    const dx = stone.x - ridge.x, dy = stone.y - ridge.y;
    const d = Math.hypot(dx, dy);
    const min = ridge.r * 0.55 + STONE_R;
    if (d > 0.01 && d < min) {
      const nx = dx / d, ny = dy / d;
      const dot = stone.vx * nx + stone.vy * ny;
      if (dot < 0) {
        stone.vx -= 1.55 * dot * nx;
        stone.vy -= 1.55 * dot * ny;
        stone.x = ridge.x + nx * min;
        stone.y = ridge.y + ny * min;
      }
    }
  }
}

// Equal-mass elastic collisions with a whisper of spin transfer; returns impact speed.
export function collideStones(stones) {
  let hardest = 0;
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = STONE_R * 2;
      if (d < 0.01 || d >= min) continue;
      const nx = dx / d, ny = dy / d;
      const push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      a.vx -= rel * nx; a.vy -= rel * ny;
      b.vx += rel * nx; b.vy += rel * ny;
      a.spin = clamp(a.spin + rel * 0.0012, -1.2, 1.2);
      b.spin = clamp(b.spin - rel * 0.0012, -1.2, 1.2);
      hardest = Math.max(hardest, rel);
    }
  }
  return hardest;
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
