import '@fontsource/oleo-script/latin-ext-700.css'; import '@fontsource/oleo-script/latin-700.css';
import '@fontsource/alegreya-sans/latin-ext-500.css'; import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-ext-700.css'; import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-ext-800.css'; import '@fontsource/alegreya-sans/latin-800.css';
import './style.css';
import * as THREE from 'three';
import { audio } from './audio.js';
import { enter, tick, journal, zoom, country, endScreen, countdown, opening } from './ui/overlay.js';
import { ticketDialog, ticketCanvases } from './ui/tickets.js';
import { DAYS } from './data/trip.js';

const $ = (s) => document.querySelector(s), body = document.body, params = new URLSearchParams(location.search);
const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 800, quality = mobile ? 1 : 2;
const renderer = new THREE.WebGLRenderer({ canvas: $('#stage'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
let dpr = Math.min(devicePixelRatio, mobile ? 1.6 : 2);
const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 2400); let aspect = 1;
function resize() { renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); aspect = innerWidth / innerHeight; cam.aspect = aspect; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

let phase = 'opening', film, open, T = 0, playing = false, cur = null, clock = 0, fadeIn = 0;
const O = { pull: 0, kick: 0, b: -1, dive: 0, idle: 0, taps: 0 };

function wipe(v) { $('#fade').style.opacity = v; }
function play(v) { playing = v; body.classList.toggle('paused', !v); $('#play').setAttribute('aria-label', v ? 'Ustavi' : 'Nadaljuj'); audio.pause(!v); }
function seek(t) { T = t; cur = null; if (phase !== 'film') { phase = 'film'; body.classList.remove('is-opening', 'is-end'); } fadeIn = 1; }
function toDay(n) { seek(film.tl.dayStart[n - 1] + 0.01); play(true); }

// ── Uvod ──
const SHOUTS = ['Hooo-ruk!', 'Še malo, še malo …', 'Kdo je to tako močno zavijal?!', 'Moj hrbet! Moj ubogi hrbet!', 'Čutim … da diši po čevapih!', 'Zdaj pa vsi skupaj!'];
function tug() { if (phase !== 'opening' || O.b >= 0) return; audio.init(); audio.play('xmas'); O.kick = 1; O.idle = 0; O.pull = Math.min(1, O.pull + 0.17); audio.tug(); opening.say(SHOUTS[Math.min(SHOUTS.length - 1, O.taps++)]); if (O.pull >= 1) burst(); }
function burst() { O.b = 0; audio.burst(); opening.titles(); setTimeout(ask, 12500); }
const STUTTER = ['Khm … ', 'a bi … ', 'a bi žele- … ', 'želela malo pod- … ', 'podrob- … ', 'Uf, preveč piškotov.'];
async function type(el, text, ms = 76) { for (const ch of text) { el.textContent += ch; await new Promise((r) => setTimeout(r, ms)); } }
async function ask() {
  const a = $('.ask'); if (!a) return; a.hidden = false; const p = a.querySelector('.bubble');
  for (const s of STUTTER) { await type(p, s); await new Promise((r) => setTimeout(r, 540)); }
  await new Promise((r) => setTimeout(r, 1000)); p.textContent = ''; await type(p, 'Bi želela pogledati, kaj vaju čaka? Gremo kar v darilo!', 50); a.querySelector('.row').hidden = false; $('#go').focus({ preventScroll: true });
}
const CEVAP = ['Čevapi so. Veliko jih je. Več vama ne smem izdati.', 'Dobro, tudi čebula je. In kajmak. Zdaj pa v darilo!', 'Jaz bi šel zraven, pa imam v decembru gužvo.']; let cv = 0;
function dive() { if (O.dive > 0) return; if (!film) { $(".bubble").textContent = "Samo trenutek, avto še ogrevamo …"; setTimeout(dive, 400); return; } O.dive = 0.001; $('#layer').classList.add('leaving'); }

$('#stage').addEventListener('pointerdown', (e) => {
  if (phase === 'opening' && open) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), cam); if (O.b < 0) tug(); else if (open.ticketAt(r)) ticketDialog(); }
  else if (phase === 'film') play(!playing);
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const act = b.dataset.act;
  if (b.id === 'tug') tug(); else if (b.id === 'go') dive(); else if (b.id === 'wait') { $('.bubble').textContent = CEVAP[cv++ % CEVAP.length]; }
  else if (b.id === 'play') { if (phase === 'end') { seek(0); play(true); } else play(!playing); } else if (b.id === 'replay' || act === 'replay') { audio.init(); seek(0); play(true); }
  else if (act === 'sound') { audio.mute(!audio.muted); b.setAttribute('aria-pressed', !audio.muted); }
  else if (act === 'journal') { if (phase === 'film') play(false); journal(cur?.day?.n || 1); } else if (act === 'tickets') { if (phase === 'film') play(false); ticketDialog(); }
  else if (b.dataset.zoom) { resume = phase === 'film' && playing; if (resume) play(false); zoom(b.dataset.zoom); }
  else if (act === 'print') window.print(); else if (b.dataset.day) journal(+b.dataset.day); else if (b.dataset.goto) { $('#journal').close(); toDay(+b.dataset.goto); }
  else if (b.dataset.jump) toDay(+b.dataset.jump); else if ('close' in b.dataset) b.closest('dialog').close();
});
let resume = false; $('#zoom').addEventListener('close', () => { if (resume && phase === 'film') play(true); resume = false; }); $('#zoom').addEventListener('click', (e) => { if (!e.target.closest('button')) $('#zoom').close(); });
addEventListener('keydown', (e) => { if (phase !== 'film' || document.querySelector('dialog[open]') || e.target.closest('button')) return; if (e.code === 'Space') { e.preventDefault(); play(!playing); } else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { const s = film.tl.segs, i = s.indexOf(film.tl.at(T)) + (e.code === 'ArrowRight' ? 1 : -1); if (s[i]) seek(s[i].t0 + 0.01); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && phase === 'film' && playing) play(false); });

// Dnevi so na črti enakomerno razporejeni, ne glede na trajanje
function railPos(t) { const S = [0, ...film.tl.dayStart, film.tl.segs.find((s) => s.type === 'letter').t0, film.tl.total], X = [0, ...DAYS.map((_, i) => 0.09 + i * 0.113), 0.945, 1]; let i = 0; while (i < S.length - 2 && t > S[i + 1]) i++; return X[i] + (X[i + 1] - X[i]) * Math.min(1, (t - S[i]) / (S[i + 1] - S[i])); }
function buildRoute() {
  const r = $('#route'); DAYS.forEach((d, i) => { const b = document.createElement('button'); b.dataset.jump = d.n; b.style.left = `${railPos(film.tl.dayStart[i]) * 100}%`; b.textContent = d.n; b.setAttribute('aria-label', `${d.n}. dan: ${d.title}`); r.append(b); });
}

// ── Zanka ──
let last = performance.now(), slow = 0, frames = 0;
function render(dt) {
  clock += dt; let out;
  if (phase === 'opening') {
    O.kick = Math.max(0, O.kick - dt * 3.2);
    if (O.b < 0) { O.idle += dt; if (O.taps && O.idle > 2.5) O.pull = Math.max(0.12, O.pull - dt * 0.015); opening.meter(O.pull); } else O.b += dt;
    if (O.dive > 0) { O.dive = Math.min(1, O.dive + dt / 2.3); wipe(THREE.MathUtils.smoothstep(O.dive, 0.72, 0.97)); if (O.dive >= 1) { audio.play('balkan'); seek(0); play(true); return; } }
    cam.clearViewOffset(); open.update(clock, cam, aspect, O); renderer.render(open.scene, cam); return;
  }
  if (phase === 'film' && playing) T += dt;
  if (phase === 'film' && T >= film.tl.total) { phase = 'end'; playing = false; body.classList.add('is-end'); body.classList.remove('paused'); endScreen(); audio.play('calm'); }
  out = film.update(Math.min(T, film.tl.total - 0.02), clock, cam, aspect);
  if (phase === 'film') {
    if (out.seg !== cur) { cur = out.seg; enter(cur); body.classList.toggle('late', false); audio.play(cur.music); honks = 0; }
    country(cur, out.q); if (cur.type === 'border' && out.q > 0.45 && !honks) { honks = 1; audio.tug(); }
    tick(out); const left = cur.t1 - T; $('#layer').classList.toggle('leaving', left < 0.45);
    if (cur.type === 'ps') { if (out.l > 0.9 && honks === 0) { honks = 1; audio.honk(); } if (out.l > 1.6 && honks === 1) { honks = 2; audio.honk(); } }
    document.querySelectorAll('#route button').forEach((b) => (+b.dataset.jump === cur.day?.n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    const p = railPos(T); $('#route-fill').style.transform = `scaleX(${p})`; $('#route-car').style.left = `${p * 100}%`;
    // Mehki prehodi med salonom, svetom in zaključkom
    const i = film.tl.segs.indexOf(cur), nx = film.tl.segs[i + 1]?.type; let f = 0; if (['stats', 'drive'].includes(nx) && ['premium', 'stats'].includes(cur.type) || ['letter', 'ps'].includes(nx)) f = 1 - Math.min(1, left / 0.5); if (cur.type === 'stats' || (cur.type === 'drive' && cur.leg === 0 && !cur.u0) || ['letter', 'ps'].includes(cur.type)) f = Math.max(f, 1 - Math.min(1, out.l / 0.7)); fadeIn = Math.max(0, fadeIn - dt * 1.4); wipe(Math.max(f, fadeIn));
  } else wipe(0);
  renderer.render(out.scene, cam);
}
let honks = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; render(dt);
  if (dt > 0.036) slow++; if (++frames === 90) { if (slow > 45 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.8); if (dpr < 1.2) body.classList.add('lite'); resize(); } frames = slow = 0; }
  requestAnimationFrame(loop);
}

(async () => {
  await Promise.all(['700 80px "Oleo Script"', '700 80px "Naslovi CSZ"', '800 60px "Alegreya Sans"', '700 60px "Alegreya Sans"', '500 60px "Alegreya Sans"'].map((f) => document.fonts.load(f, 'AČŠŽčšžđć')));
  const { makeOpening } = await import('./scenes/opening.js'); ticketCanvases(); open = makeOpening(); opening.start();
  const testing = import.meta.env.DEV && (params.has('t') || params.has('o'));
  if (!testing) { render(0); $('#loading').classList.add('gone'); requestAnimationFrame(loop); }

  const { makeDirector } = await import('./film/director.js'); film = await makeDirector(renderer, quality); buildRoute(); setInterval(countdown, 1000);
  if (testing) { $('#loading').classList.add('gone'); window.__app = { film, O, burst, ask, render, at(t) { seek(t); fadeIn = 0; clock = t; render(0); }, opening(o) { phase = 'opening'; Object.assign(O, o); clock = 3; render(0); }, end() { seek(film.tl.total); render(0); } }; window.done = 1; }
  else renderer.compile(film.world, cam);
  body.classList.add('ready');
})().catch((e) => { console.error(e); $('#loading').classList.remove('gone'); $('#loading p').textContent = 'Darilo se je zataknilo. Osvežita stran ali poskusita v drugem brskalniku.'; });
