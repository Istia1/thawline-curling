// audio.js — small synthesized rink sounds: stone rumble, granite click, brush, crowd hush.
let ctx = null, master = null, rumble = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch { ctx = null; }
}

export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }

export function setRumble(speed, sweeping) {
  if (!ctx) return;
  if (!rumble) {
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    const gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(master); src.start();
    rumble = { gain, filter };
  }
  const level = Math.min(0.22, speed / 2600) * (sweeping ? 1.5 : 1);
  rumble.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.08);
  rumble.filter.frequency.setTargetAtTime(sweeping ? 900 : 420, ctx.currentTime, 0.1);
}

export function graniteClick(strength) {
  if (!ctx) return;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(2100 + Math.random() * 500, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 0.07);
  gain.gain.setValueAtTime(Math.min(0.5, strength / 700), ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
  osc.connect(gain).connect(master); osc.start(); osc.stop(ctx.currentTime + 0.12);
}

export function scoreChime(good) {
  if (!ctx) return;
  [good ? 523 : 330, good ? 784 : 262].forEach((freq, i) => {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    const t = ctx.currentTime + i * 0.14;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.18, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain).connect(master); osc.start(t); osc.stop(t + 0.55);
  });
}
