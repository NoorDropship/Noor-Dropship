let ctx = null;
export function initAudio() {
  if (ctx) return;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}
function tone(freq, t0, dur, vol = 0.14, type = "sine") {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  o.frequency.setValueAtTime(freq, t0);
  o.frequency.linearRampToValueAtTime(freq * 1.02, t0 + dur * 0.4);
  o.frequency.linearRampToValueAtTime(freq, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.06);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.05);
}
export function adhan() {
  if (!ctx) return;
  const t0 = ctx.currentTime + 0.1;
  const motif = [[196, 1.2], [233, 1.0], [262, 1.6], [233, 0.8], [196, 1.8]];
  let at = t0;
  for (const [f, d] of motif) { tone(f, at, d, 0.11, "sine"); tone(f * 2, at, d, 0.025); at += d * 0.9; }
}
export function pling() {
  if (!ctx) return;
  const t0 = ctx.currentTime;
  tone(880, t0, 0.12, 0.08, "triangle");
  tone(1318, t0 + 0.09, 0.2, 0.07, "triangle");
}
export function fanfare() {
  if (!ctx) return;
  const t0 = ctx.currentTime;
  [[523, 0], [659, 0.12], [784, 0.24], [1046, 0.38]].forEach(([f, dt]) => tone(f, t0 + dt, 0.35, 0.09, "triangle"));
}
export function thud() {
  if (!ctx) return;
  tone(110, ctx.currentTime, 0.18, 0.16, "square");
}
let padOn = false;
export function startPad() {
  if (!ctx || padOn) return;
  padOn = true;
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o1.type = "sine"; o2.type = "sine";
  o1.frequency.value = 98; o2.frequency.value = 98 * 1.005;
  f.type = "lowpass"; f.frequency.value = 320;
  g.gain.value = 0.022;
  o1.connect(f); o2.connect(f); f.connect(g).connect(ctx.destination);
  o1.start(); o2.start();
  setInterval(() => {
    const base = [98, 110, 87, 78][Math.floor(Math.random() * 4)];
    o1.frequency.linearRampToValueAtTime(base, ctx.currentTime + 6);
    o2.frequency.linearRampToValueAtTime(base * 1.005, ctx.currentTime + 6);
  }, 7000);
}
