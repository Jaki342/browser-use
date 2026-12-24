import { DAYS } from '../data/trip.js';
/** Sestavi časovnico filma. legs[i] ustreza i-temu premiku med postanki. */
export function buildTimeline(legs) {
  const segs = []; let t = 0; const add = (s) => { s.t0 = t; t += s.dur; s.t1 = t; segs.push(s); return s; };
  add({ type: 'ad', dur: 19.5, music: 'balkan' }); add({ type: 'premium', dur: 9.5, music: 'balkan' }); add({ type: 'stats', dur: 9.5, music: 'balkan' });
  const signs = { 1: 'foto', 2: 'cevap', 4: 'cik', 7: 'opozorilo', 8: 'premium', 10: 'pivo', 15: 'cik2' };
  let i = 0; const dayStart = [];
  for (const d of DAYS) { dayStart.push(t); d.stops.forEach((stop, k) => {
    const leg = legs[i], sign = signs[i] === 'cik2' ? null : signs[i]; const dur = Math.max(k === 0 ? 4.6 : 2.7, Math.min(6.2, 2.3 + leg.len * 0.017), sign ? 4.6 : 0);
    add({ type: 'drive', leg: i, day: d, title: k === 0, sign, dur, music: 'balkan', style: ['chase', 'side', 'front', 'heli'][i % 4] }); add({ type: 'stop', stop, leg: i, day: d, dur: stop === 'sela' ? 5 : 4.9, music: 'balkan' }); i++;
  }); }
  add({ type: 'letter', dur: 33, music: 'calm' }); add({ type: 'ps', dur: 6, music: 'calm' });
  return { segs, total: t, dayStart, at(x) { return segs.find((s) => x < s.t1) || segs[segs.length - 1]; } };
}
