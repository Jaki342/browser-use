// Glasba in zvoki nastajajo sproti z Web Audio. Balkanska tema je izvirna, božična je ljudska ("We Wish You a Merry Christmas").
let ctx, master, music, timer, mode = null, next = 0, step = 0, muted = false, noiseBuf;
const N = (n) => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return 440 * 2 ** (({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] - 4) * 12 - 9) / 12); };

const XMAS = 'D5:2 G5:2 G5:1 A5:1 G5:1 F#5:1 E5:2 E5:2 E5:2 A5:2 A5:1 B5:1 A5:1 G5:1 F#5:2 D5:2 D5:2 B5:2 B5:1 C6:1 B5:1 A5:1 G5:2 E5:2 D5:1 D5:1 E5:2 A5:2 F#5:2 G5:4'.split(' ').map((s) => { const [n, d] = s.split(':'); return [n, +d]; });
// 7/8 (3+2+2), D-mol / hidžaz
const BALKAN = [
  ['D5 . F5 A5 . G5 F5', 'Dm'], ['E5 . F5 G5 . F5 E5', 'A'], ['F5 . A5 D6 . C6 A5', 'Dm'], ['Bb5 . A5 G5 . . .', 'Gm'],
  ['G5 . Bb5 A5 . G5 F5', 'Gm'], ['F5 . A5 G5 . F5 E5', 'Dm'], ['C#5 . E5 G5 F5 E5 C#5', 'A'], ['D5 . . D5 . . .', 'Dm'],
  ['A5 A5 A5 Bb5 A5 G5 A5', 'Dm'], ['G5 G5 G5 A5 G5 F5 G5', 'Gm'], ['A5 . D6 C#6 . Bb5 A5', 'A'], ['A5 . . . . . .', 'A'],
  ['D6 . C6 Bb5 . A5 G5', 'Gm'], ['A5 . G5 F5 . E5 D5', 'Dm'], ['E5 F5 G5 F5 . E5 C#5', 'A'], ['D5 . . D5 . . .', 'Dm'],
];
const CH = { Dm: ['D3', 'F4', 'A4', 'D4'], Gm: ['G2', 'G4', 'Bb4', 'D4'], A: ['A2', 'E4', 'G4', 'C#4'], D: ['D3', 'F#4', 'A4', 'D4'], G: ['G2', 'G4', 'B4', 'D4'], Bm: ['B2', 'F#4', 'B4', 'D4'], A2: ['A2', 'E4', 'A4', 'C#4'] };
const CALM = [['D', 'F#5', 'A5'], ['G', 'B5', 'A5'], ['Bm', 'F#5', 'D5'], ['A2', 'E5', '.'], ['D', 'A5', 'D6'], ['G', 'B5', 'G5'], ['A2', 'A5', 'E5'], ['D', 'F#5', '.']];

function voice(type, f, t, d, vol, { a = 0.01, det = 0, cut = 4000, vib = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(), q = ctx.createBiquadFilter(); o.type = type; o.frequency.value = f; o.detune.value = det; q.type = 'lowpass'; q.frequency.value = cut;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0.0001, t + Math.max(a, d * 0.6), d * 0.25);
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.6; lg.gain.value = vib; l.connect(lg).connect(o.detune); l.start(t); l.stop(t + d * 2 + 0.2); }
  o.connect(q).connect(g).connect(music); o.start(t); o.stop(t + d * 2 + 0.2);
}
function hit(t, f, vol, d = 0.08, out = music) { const s = ctx.createBufferSource(), g = ctx.createGain(), q = ctx.createBiquadFilter(); s.buffer = noiseBuf; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 0.8; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(q).connect(g).connect(out); s.start(t, Math.random() * 0.5, d + 0.05); }
const accordion = (n, t, d) => { for (const det of [-9, 0, 9]) voice('sawtooth', N(n), t, d, 0.034, { det, cut: 2600, a: 0.025, vib: 5 }); voice('square', N(n) / 2, t, d, 0.012, { cut: 1400 }); };
const bell = (n, t, d = 0.9) => { voice('sine', N(n), t, d, 0.13); voice('sine', N(n) * 3.01, t, d * 0.4, 0.03); voice('sine', N(n) * 5.4, t, 0.12, 0.012); };

function tick() {
  if (!ctx || ctx.state !== 'running' || !mode) return;
  if (next < ctx.currentTime) next = ctx.currentTime + 0.06;
  while (next < ctx.currentTime + 0.35) {
    if (mode === 'xmas') { const [n, d] = XMAS[step % XMAS.length], b = 0.19; bell(n, next, 0.8); if (d >= 2) voice('triangle', N(n) / 4, next, 0.5, 0.05); hit(next, 7000, 0.02, 0.05); next += d * b; }
    else if (mode === 'balkan') {
      const e = 0.172, i = step % 7, bar = BALKAN[Math.floor(step / 7) % BALKAN.length], mel = bar[0].split(' '), ch = CH[bar[1]];
      if (mel[i] !== '.') { let d = 1; while (mel[i + d] === '.') d++; accordion(mel[i], next, d * e); }
      if (i === 0) { voice('triangle', N(ch[0]), next, 0.32, 0.2, { cut: 700 }); hit(next, 130, 0.5, 0.13); } else if (i === 3 || i === 5) { voice('triangle', N(ch[0]) * (i === 5 ? 1.5 : 1), next, 0.2, 0.13, { cut: 700 }); hit(next, 190, 0.26, 0.09); }
      if (i === 2 || i === 4 || i === 6) for (const n of ch.slice(1)) voice('triangle', N(n), next, 0.09, 0.035, { cut: 2200 });
      hit(next, i === 2 || i === 4 || i === 6 ? 3400 : 6500, i % 2 ? 0.03 : 0.055, 0.05); next += e;
    } else { const e = 0.36, i = step % 8, [c, m1, m2] = CALM[Math.floor(step / 8) % CALM.length], ch = CH[c], ar = [ch[0], ch[3], ch[1], ch[2], ch[3], ch[1], ch[2], ch[1]]; voice('triangle', N(ar[i]), next, 0.9, i ? 0.045 : 0.09, { cut: 1500 }); if (i === 0) voice('sine', N(m1), next, 1.5, 0.1, { a: 0.05, vib: 4 }); if (i === 5 && m2 !== '.') voice('sine', N(m2), next, 1.1, 0.08, { a: 0.05, vib: 4 }); next += e; }
    step++;
  }
}
export const audio = {
  init() {
    if (ctx) return; ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); music = ctx.createGain(); const c = ctx.createDynamicsCompressor(); master.gain.value = muted ? 0 : 0.8; music.connect(c).connect(master).connect(ctx.destination);
    const d = ctx.createDelay(1), f = ctx.createGain(); d.delayTime.value = 0.23; f.gain.value = 0.2; music.connect(d).connect(f).connect(c); f.connect(d);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; timer = setInterval(tick, 90);
  },
  play(m) { if (mode === m) return; mode = m; step = 0; if (!ctx) return; const t = ctx.currentTime; music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(0, t, 0.12); music.gain.setTargetAtTime(m ? (m === 'balkan' ? 0.62 : 0.85) : 0, t + 0.5, 0.35); next = t + 0.5; },
  pause(p) { if (ctx) p ? ctx.suspend() : ctx.resume(); },
  mute(v) { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : 0.8, ctx.currentTime, 0.05); },
  get muted() { return muted; },
  tug() { if (ctx) for (let i = 0; i < 3; i++) hit(ctx.currentTime + i * 0.05, 1500 + i * 700, 0.35, 0.09, master); },
  burst() { if (!ctx) return; const t = ctx.currentTime; hit(t, 220, 1.4, 0.5, master); hit(t, 3000, 0.8, 0.7, master); ['D5', 'F#5', 'A5', 'D6', 'F#6'].forEach((n, i) => bell(n, t + 0.15 + i * 0.09, 1.2)); },
  honk() { if (!ctx) return; const t = ctx.currentTime; for (const f of [415, 523]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.02); g.gain.setValueAtTime(0.09, t + 0.2); g.gain.linearRampToValueAtTime(0, t + 0.25); o.connect(g).connect(master); o.start(t); o.stop(t + 0.3); } },
};
