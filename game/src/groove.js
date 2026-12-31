// groove.js — the thawline itself: a field of melted grooves the ice remembers.
// Every sliding stone carves depth + direction into the cells it crosses; a later
// stone that finds a groove is pulled along it and slides farther inside it.
export class GrooveField {
  constructor(sheet, cell = 15) {
    this.sheet = sheet;
    this.cell = cell;
    this.cols = Math.ceil(sheet.w / cell);
    this.rows = Math.ceil(sheet.h / cell);
    this.depth = new Float32Array(this.cols * this.rows);
    this.dirX = new Float32Array(this.cols * this.rows);
    this.dirY = new Float32Array(this.cols * this.rows);
  }

  indexAt(x, y) {
    const c = Math.floor((x - this.sheet.x) / this.cell);
    const r = Math.floor((y - this.sheet.y) / this.cell);
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return -1;
    return r * this.cols + c;
  }

  // Melt the ice under a moving stone. Sweeping ahead of it melts deeper.
  melt(x, y, vx, vy, amount) {
    const speed = Math.hypot(vx, vy);
    if (speed < 8) return;
    const dx = vx / speed, dy = vy / speed;
    for (const [ox, oy, w] of [[0, 0, 1], [-dy * 11, dx * 11, 0.45], [dy * 11, -dx * 11, 0.45]]) {
      const i = this.indexAt(x + ox, y + oy);
      if (i < 0) continue;
      const add = amount * w;
      const total = this.depth[i] + add;
      this.dirX[i] = (this.dirX[i] * this.depth[i] + dx * add) / total;
      this.dirY[i] = (this.dirY[i] * this.depth[i] + dy * add) / total;
      this.depth[i] = Math.min(1.6, total);
    }
  }

  sample(x, y) {
    const i = this.indexAt(x, y);
    if (i < 0 || this.depth[i] <= 0.03) return null;
    return { depth: this.depth[i], dx: this.dirX[i], dy: this.dirY[i] };
  }

  // Between ends the sheet partly refreezes, but the lines of the match remain.
  refreeze(keep = 0.7) {
    for (let i = 0; i < this.depth.length; i++) this.depth[i] *= keep;
  }

  clear() { this.depth.fill(0); }

  carvedCells() {
    let n = 0;
    for (const d of this.depth) if (d > 0.12) n++;
    return n;
  }
}
