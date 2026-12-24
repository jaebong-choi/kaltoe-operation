// 효과음과 배경음악을 모두 코드로 합성 (외부 음원 없음)
let ctx, master, music, timer, step = 0, next = 0, tense = false;
export let muted = false;
export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
  music = ctx.createGain(); music.gain.value = 0.22; music.connect(master);
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
function tone(f, d, { type = 'square', v = 0.2, to = f, t = 0, out = master } = {}) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), s = Math.max(ctx.currentTime, t || ctx.currentTime);
  o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + d);
  g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(0.001, s + d);
  o.connect(g).connect(out); o.start(s); o.stop(s + d + 0.02);
}
let nb;
function noise(d, v, freq, t = 0, out = master) {
  if (!ctx) return;
  if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), at = Math.max(ctx.currentTime, t);
  s.buffer = nb; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.001, at + d);
  s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + d);
}
let lastEat = 0;
export const sfx = {
  eat(size, combo) {
    if (!ctx || ctx.currentTime - lastEat < 0.035) return; lastEat = ctx.currentTime;
    const f = 340 * Math.pow(2, Math.min(combo, 24) / 24) / (1 + size * 0.12);
    tone(f, 0.09, { type: 'triangle', v: 0.3, to: f * 1.7 }); noise(0.07 + size * 0.03, 0.12 + size * 0.03, 2600 / size);
  },
  dash() { noise(0.28, 0.35, 900); tone(180, 0.22, { type: 'sawtooth', v: 0.08, to: 520 }); },
  hit() { tone(260, 0.3, { v: 0.25, to: 70 }); noise(0.2, 0.3, 400); },
  bump() { tone(120, 0.08, { type: 'sine', v: 0.25, to: 80 }); },
  level() { [523, 659, 784, 1047].forEach((f, i) => ctx && tone(f, 0.16, { v: 0.16, t: ctx.currentTime + i * 0.07 })); },
  power() { [440, 660, 880].forEach((f, i) => ctx && tone(f, 0.14, { type: 'triangle', v: 0.28, t: ctx.currentTime + i * 0.06 })); },
  boss() { [196, 185, 174, 130].forEach((f, i) => ctx && tone(f, 0.32, { type: 'sawtooth', v: 0.16, t: ctx.currentTime + i * 0.2 })); },
  bossHit() { tone(500, 0.2, { v: 0.25, to: 140 }); noise(0.16, 0.4, 1500); },
  stamp() { noise(0.16, 0.9, 160); tone(95, 0.25, { type: 'sine', v: 0.7, to: 45 }); },
  win() { [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => ctx && tone(f, 0.22, { v: 0.16, t: ctx.currentTime + i * 0.13 })); },
  lose() { [392, 370, 349, 262].forEach((f, i) => ctx && tone(f, 0.4, { type: 'triangle', v: 0.3, t: ctx.currentTime + i * 0.3 })); },
};
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
const BASS = [36, 43, 40, 43, 41, 36, 43, 43], LEAD = [72, 0, 76, 79, 0, 76, 74, 0, 72, 74, 0, 76, 71, 0, 67, 0, 69, 0, 72, 76, 0, 74, 72, 0, 74, 0, 79, 77, 0, 74, 71, 0];
export function startMusic() {
  if (!ctx) return; stopMusic(); step = 0; next = ctx.currentTime + 0.1;
  timer = setInterval(() => {
    if (next < ctx.currentTime - 0.5) next = ctx.currentTime; // 탭이 쉬었다 돌아온 경우
    while (next < ctx.currentTime + 0.15) {
      const d = tense ? 0.115 : 0.15, i = step % 32;
      if (i % 4 === 0) tone(hz(BASS[(step >> 2) % 8]), d * 3, { type: 'triangle', v: 0.7, t: next, out: music });
      if (i % 4 === 2) noise(0.05, 0.35, 5000, next, music);
      if (i % 8 === 4) noise(0.1, 0.5, 1700, next, music);
      if (LEAD[i]) tone(hz(LEAD[i] + (tense ? 2 : 0)), d * 1.5, { v: 0.2, t: next, out: music });
      next += d; step++;
    }
  }, 40);
}
export function stopMusic() { clearInterval(timer); }
export function setTense(v) { tense = v; }
