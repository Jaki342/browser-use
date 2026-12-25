import CREDITS from '../data/credits.json';
import { DRIVE_MAX, CAR_FEATURES, PREMIUM, STATS, SIGNS, COUNTRY, BORDERS, STOPS, DAYS, LETTER, DEPARTURE } from '../data/trip.js';
import { FOOD } from './food.js';
import { AD_T, AD_END, LETTER_TYPE, LETTER_SIGN } from '../film/timeline.js';

const layer = document.querySelector('#layer');
export const photo = (k) => `${import.meta.env.BASE_URL}photos/${k}.jpg`;
export const flag = (k) => `${import.meta.env.BASE_URL}flags/${k}.png`;
const by = (k) => (CREDITS[k] ? `Foto: ${esc(CREDITS[k].by)}` : 'Vidimo se doma!');
const zoomable = (k, attr = '') => `<button class="zoomable" data-zoom="${k}" aria-label="Povečaj fotografijo: ${STOPS[k].name}"><img src="${photo(k)}" alt="${STOPS[k].name}" ${attr}></button>`;
const names = (d) => [d.from, ...d.stops].map((s) => STOPS[s].name).join(' → ');
const set = (cls, html) => { layer.className = cls; layer.innerHTML = html; };
let stats = [], letterLen = 0;

const VIEW = {
  ad: () => set('v-ad', `<h1 class="ad-title"><span>Vaše uradno potovalno vozilo</span>Hyundai i30<em>Balkan Family Edition</em></h1><ul class="ad-lines"></ul><p class="ad-end">Vozovnici za zadnja sedeža sta že rezervirani!</p>`),
  premium: () => set('v-premium', `<h2>Balkan Family Premium</h2><ul>${PREMIUM.map((p, i) => `<li style="--d:${0.5 + i * 1.6}s">${p}</li>`).join('')}</ul>`),
  stats: () => { set('v-stats', `<p class="promise">${DRIVE_MAX}<span>Nikamor se nam ne mudi. Vmes so kava, razgledi in čevapi.</span></p>` + STATS.map(([n, l], i) => `<div style="--d:${3 + i * 1.4}s"><b data-n="${n}">${typeof n === 'number' ? 0 : n}</b><span>${l}</span></div>`).join('')); stats = [...layer.querySelectorAll('b')]; },
  drive: (s) => set('v-drive', (s.title ? `<header class="day"><p>${s.day.n}. dan</p><h2>${s.day.title}</h2><p class="leg">${names(s.day)}</p><p class="time">Vožnja: ${s.day.time}</p></header>` : '') + (s.sign ? sign(s.sign) : '')),
  stop: (s) => { const p = STOPS[s.stop]; set('v-stop', `<figure class="postcard">${zoomable(s.stop)}<figcaption>${by(s.stop)}</figcaption></figure><div class="stop-text"><h2>${p.name}</h2><p>${p.see}</p><p class="eat">${FOOD[p.food]}<span>${p.eat[0].toUpperCase()}${p.eat.slice(1)}</span></p></div>`); const nx = DAYS.flatMap((d) => d.stops), n = nx[nx.indexOf(s.stop) + 1]; if (n) new Image().src = photo(n); },
  border: (s) => { const b = BORDERS[s.b], A = COUNTRY[b.from], B = COUNTRY[b.to]; set('v-border', `<div class="flag"><div class="flip"><img class="old" src="${flag(b.from)}" alt=""><img class="new" src="${flag(b.to)}" alt=""></div></div><div class="lands"><h2 class="old">${A.name}</h2><h2 class="new">${B.name}</h2></div><p class="tip">${b.tip}</p>${b.control ? `<div class="stamp" aria-hidden="true"><span>Vstop</span><b>${B.name}</b><span>${b.date}</span></div>` : ''}`); },
  letter: () => { set('v-letter', `<div class="letter">${LETTER.map((l, i) => `<p class="${i === 0 ? 'hi' : i === 4 ? 'key' : ''}"><span></span><i>${l}</i></p>`).join('')}<div class="sign-off"><strong>Vesel božič, mami in ati!</strong><p>Z ljubeznijo,<br>Jakob in Nika <span class="heart">❤</span></p></div></div>`); letterLen = LETTER.reduce((a, l) => a + l.length + 14, 0); },
  ps: () => set('v-ps', `<p class="honk h1">Tu!</p><p class="honk h2">Tuuu!</p><div class="ps"><b>P. S.</b> Voznika sprejemata napitnine v obliki čevapov.</div>`),
};
const sign = (k) => `<aside class="roadsign ${k}"><b>${SIGNS[k][0]}</b><p>${SIGNS[k][1]}</p></aside>`;
export function enter(seg) { document.body.dataset.seg = seg.type; VIEW[seg.type](seg); feat = -1; }
let feat = -1;
export function tick({ seg, l }) {
  if (seg.type === 'ad') { const T = AD_T; let k = -1; while (k < T.length - 1 && l >= T[k + 1]) k++; if (k !== feat) { feat = k; layer.classList.toggle('past-title', k >= 0); layer.querySelector('.ad-lines').innerHTML = k < 0 ? '' : CAR_FEATURES[k].map((f, i) => `<li style="--d:${i * 1.3}s">${f}</li>`).join(''); } layer.classList.toggle('closing', l > AD_END); }
  if (seg.type === 'premium') layer.classList.toggle('reserved', l > 7);
  if (seg.type === 'stats') stats.forEach((b, i) => { const n = +b.dataset.n; if (Number.isNaN(n)) return; const u = Math.min(1, Math.max(0, (l - 3.1 - i * 1.4) / 1.3)); b.textContent = String(Math.round(n * (1 - (1 - u) ** 3))).replace(/\B(?=(\d{3})+$)/, '.'); });
  if (seg.type === 'letter') {
    let c = Math.max(0, (l - 0.8) / LETTER_TYPE) * letterLen; layer.querySelectorAll('.letter > p').forEach((p, i) => { const s = LETTER[i], n = Math.max(0, Math.min(s.length, Math.floor(c))); c -= s.length + 14; const [a, b] = p.children; if (a.textContent.length !== n) { a.textContent = s.slice(0, n); b.textContent = s.slice(n); } });
    layer.classList.toggle('signed', l > LETTER_SIGN);
  }
}

const esc = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** Avtorji fotografij (licence CC zahtevajo navedbo). */
const credits = (d) => { const l = d.stops.filter((s) => CREDITS[s]); return l.length ? `<details class="credits"><summary>Avtorji fotografij</summary>${l.map((s) => { const c = CREDITS[s]; return `<p>${STOPS[s].name}: <a href="${esc(c.page)}" target="_blank" rel="noopener">${esc(c.by)}</a>, ${c.licurl ? `<a href="${esc(c.licurl)}" target="_blank" rel="noopener">${esc(c.lic)}</a>` : esc(c.lic)}, obrezano</p>`; }).join('')}</details>` : ''; };

export function journal(day = 1) {
  const d = DAYS[day - 1], el = document.querySelector('#journal');
  el.querySelector('.pages').innerHTML = `<div class="tabs" role="group" aria-label="Izberi dan">${DAYS.map((x) => `<button data-day="${x.n}" ${x.n === day ? 'aria-current="true"' : ''}>${x.n}. dan</button>`).join('')}</div>
    <h2>${d.title}</h2><p class="route-line">${names(d)}<br><strong>Vožnja: ${d.time}</strong> (${DRIVE_MAX.toLowerCase()})</p>
    <div class="places">${d.stops.map((s) => `<article>${zoomable(s, 'loading="lazy"')}<div><h3>${STOPS[s].name}</h3><p>${STOPS[s].see}</p><p class="eat">${FOOD[STOPS[s].food]}<span>${STOPS[s].eat}</span></p></div></article>`).join('')}</div>
    <p><strong>Najlepši razgledi:</strong> ${d.views}</p><p class="note">${d.note}</p><button class="btn small" data-goto="${day}">Predvajaj ta dan</button>${credits(d)}`;
  if (!el.open) el.showModal(); el.scrollTop = 0;
}

/** Fotografija čez cel zaslon. */
export function zoom(k) { const el = document.querySelector('#zoom'); el.querySelector('.big').innerHTML = `<img src="${photo(k)}" alt="${STOPS[k].name}"><p><strong>${STOPS[k].name}</strong> ${by(k)}</p>`; el.showModal(); }
/** Značka države, v kateri je avto. */
let here = null;
export function country(seg, q) { const k = seg?.type === 'border' && q > 0.4 ? seg.landTo : seg?.land, el = document.querySelector('#country'); if ((k || '') === here) return; here = k || ''; el.hidden = !k; if (k) el.innerHTML = `<img src="${flag(k)}" alt=""><span>${COUNTRY[k].name}</span>`; }

export function endScreen() {
  document.body.dataset.seg = 'end';
  set('v-end', `<div class="collage" aria-hidden="true">${['plitvice', 'mostar', 'sarajevo', 'kotor', 'jajce', 'dubrovnik', 'blagaj', 'rastoke'].map((k, i) => `<figure class="postcard" style="--i:${i}"><img src="${photo(k)}" alt=""><figcaption>${STOPS[k].name}</figcaption></figure>`).join('')}</div>
    <div class="end-card"><h2>Najina naslednja družinska dogodivščina se približuje!</h2><div class="count" role="timer">${['dni', 'ur', 'minut', 'sekund'].map((u) => `<div><b></b><span>${u}</span></div>`).join('')}</div><p>Predvideni odhod: 1. maj 2027, Sela pri Dobovi</p><div class="row"><button class="btn" data-act="tickets">Odpri vozovnici</button><button class="btn ghost" data-act="replay">Poglejmo še enkrat</button></div></div>`);
  countdown();
}
export function countdown() {
  const b = document.querySelectorAll('.count b'); if (!b.length) return; let s = Math.floor((new Date(DEPARTURE) - Date.now()) / 1000);
  if (s <= 0) { document.querySelector('.count').textContent = 'Gremo!'; return; }
  const v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]; b.forEach((e, i) => (e.textContent = i ? String(v[i]).padStart(2, '0') : v[i]));
}

/** Uvod: naslovi po poku darila in zatikajoči se Božiček. */
export const opening = {
  start() { set('v-open', `<h1 class="to">Mami in ati,<br>nekaj je prispelo za vaju</h1><div class="tug"><p class="santa-says" aria-live="polite">Božička sama ne zmoreta. Tapkajta po darilu!</p><button class="btn" id="tug">Potegnimo skupaj!</button><div class="meter" aria-hidden="true"><i></i></div></div>`); },
  say(t) { const p = layer.querySelector('.santa-says'); if (p) p.textContent = t; },
  meter(v) { const i = layer.querySelector('.meter i'); if (i) i.style.transform = `scaleX(${v})`; },
  titles() { set('v-open burst', `<div class="titles"><p class="t1">Božično darilo za mami in atija</p><h1>Balkan Road Trip</h1><p class="t3">1. maj – 8. maj 2027</p><p class="t4">Datum lahko nekoliko variira glede na razpoložljivost.</p><p class="t5">V ceno sta vključena tudi 2 osebna voznika.</p></div><div class="ask" hidden><p class="bubble" aria-live="polite"></p><div class="row" hidden><button class="btn" id="go">Kaj nas čaka?</button><button class="btn ghost" id="wait">Najprej o čevapih</button></div></div>`); },
};
