import { DAYS, BORDERS } from '../data/trip.js';
/** Začetki posameznih predstavitev avta v oglasu in začetek zaključnega stavka. */
export const AD_T = [8.5, 15, 21, 27, 32.5], AD_END = 38;
/** Pismo: trajanje izpisovanja in trenutek podpisa. */
export const LETTER_TYPE = 48, LETTER_SIGN = 50.5;
const NEAR = 4, STOP_S = 11.5, BORDER_S = 11;
/** Sestavi časovnico filma. legs[i] ustreza i-temu premiku med postanki. Vsako besedilo ima čas, da ga v miru prebereta. */
export function buildTimeline(legs, gates) {
  const segs = []; let t = 0; const add = (s) => { s.t0 = t; t += s.dur; s.t1 = t; segs.push(s); return s; };
  add({ type: 'ad', dur: 45, music: 'balkan' }); add({ type: 'premium', dur: 11, music: 'balkan' }); add({ type: 'stats', dur: 17, music: 'balkan' });
  const signs = { 2: 'cevap', 5: 'cik', 8: 'opozorilo', 11: 'pivo' };
  let i = 0, land = BORDERS[0].from; const dayStart = [];
  for (const d of DAYS) { dayStart.push(t); d.stops.forEach((stop, k) => {
    const leg = legs[i], b = BORDERS.findIndex((x) => x.leg === i), base = { leg: i, day: d, music: 'balkan', style: ['chase', 'side', 'front', 'heli'][i % 4] };
    const drive = (u0, u1, title, sign) => add({ type: 'drive', ...base, land, title, sign, u0, u1, len: leg.len * (u1 - u0), dur: Math.max(title || sign ? 9.5 : 3.4, Math.min(6.5, 2.6 + leg.len * (u1 - u0) * 0.017)) });
    if (b < 0) drive(0, 1, k === 0, signs[i]);
    else {
      const s = gates[b].s, u0 = (s - NEAR) / leg.len, u1 = (s + NEAR + 2) / leg.len;
      drive(0, u0, k === 0); add({ type: 'border', ...base, b, u0, u1, us: (s - 2.7) / leg.len, dur: BORDER_S, land, landTo: BORDERS[b].to }); land = BORDERS[b].to; drive(u1, 1, false, signs[i]);
    }
    add({ type: 'stop', stop, land, ...base, dur: STOP_S }); i++;
  }); }
  add({ type: 'letter', dur: 66, music: 'calm' }); add({ type: 'ps', dur: 12, music: 'calm' });
  return { segs, total: t, dayStart, at(x) { return segs.find((s) => x < s.t1) || segs[segs.length - 1]; } };
}
