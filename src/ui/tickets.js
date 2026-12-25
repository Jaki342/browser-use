import { TICKETS } from '../data/trip.js';

const W = 2400, H = 1040;
/** Nariše vozovnico v visoki ločljivosti. Isto platno uporabljamo za 3D, prenos in tisk. */
export function drawTicket(t) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const F = (w, s, f = 'Alegreya Sans') => { g.font = `${w} ${s}px "${f}"`; }, STUB = 1790;
  g.beginPath(); g.roundRect(0, 0, W, H, 46); g.clip();
  g.fillStyle = '#fff3da'; g.fillRect(0, 0, W, H);
  // Pokrajina v ozadju
  const sky = g.createLinearGradient(0, 0, 0, 430); sky.addColorStop(0, '#f2b35e'); sky.addColorStop(1, '#fbe3b0'); g.fillStyle = sky; g.fillRect(0, 0, STUB, 430);
  g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(1370, 235, 105, 0, 7); g.fill();
  const hills = (y, a, col, k) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 430); for (let x = 0; x <= STUB; x += 10) g.lineTo(x, y - Math.abs(Math.sin(x * k + a)) * 120 - Math.sin(x * k * 2.7 + a) * 28); g.lineTo(STUB, 430); g.fill(); };
  hills(400, 1, '#c98a55', 0.0042); hills(425, 2.4, '#7c8f55', 0.0061); hills(470, 0.4, '#3f6b4f', 0.0083);
  g.fillStyle = '#fff3da'; g.fillRect(0, 430, STUB, H);
  g.fillStyle = '#a3241d'; g.fillRect(STUB, 0, W - STUB, H);
  // Naslov
  g.fillStyle = '#4b1d10'; F(700, 156, 'Oleo Script", "Naslovi CSZ'); g.fillText('Balkan Road Trip 2027', 90, 240); F(800, 44); g.fillStyle = '#4b1d10'; g.fillText('VOZOVNICA ' + t.no, 96, 90);
  const field = (x, y, l, v, s = 62, max = 780) => { g.fillStyle = '#93583a'; F(700, 36); g.fillText(l, x, y); g.fillStyle = '#2b1711'; F(800, s); g.fillText(v, x, y + s + 2, max); };
  field(96, 510, t.role, t.name, 92, 860); field(1010, 510, 'Sedež', t.seat, 80, 420); field(1440, 510, 'Razred', t.cls, 52, 320);
  field(96, 690, 'Odhod', 'Sela pri Dobovi', 62, 460); field(600, 690, 'Termin', '1.–8. maj 2027', 62, 420); field(1080, 690, 'Osebna voznika', 'Jakob in Nika', 62, 460);
  field(96, 840, 'Vozilo', 'Hyundai i30 karavan, kovinsko rjavo-bronaste barve', 52, 1090); field(1250, 840, 'Vožnja', 'največ 3–4 ure na dan', 52, 500);
  g.fillStyle = '#7a5a48'; F(500, 36); g.fillText('Datum se lahko nekoliko spremeni glede na razpoložljivost.', 96, 990);
  // Odrezek
  g.strokeStyle = '#fff3da'; g.setLineDash([22, 20]); g.lineWidth = 7; g.beginPath(); g.moveTo(STUB, 40); g.lineTo(STUB, H - 40); g.stroke(); g.setLineDash([]);
  g.globalCompositeOperation = 'destination-out'; for (const y of [0, H]) { g.beginPath(); g.arc(STUB, y, 40, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over';
  const m = (STUB + W) / 2; g.textAlign = 'center'; g.fillStyle = '#fff3da'; F(700, 74, 'Oleo Script", "Naslovi CSZ'); g.fillText('Družinski VIP', m, 130); F(800, 250); g.fillText(t.no, m, 390); F(700, 50); g.fillText(t.name, m, 470, 520); F(500, 42); g.fillText('Sedež: ' + t.seat, m, 535);
  g.save(); g.translate(m, 760); g.rotate(-0.16); g.strokeStyle = '#ffd27a'; g.fillStyle = '#ffd27a'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 160, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 140, 0, 7); g.stroke(); F(700, 70, 'Oleo Script", "Naslovi CSZ'); g.fillText('Čevapi', 0, -10); F(800, 46); g.fillText('VKLJUČENI', 0, 48); g.restore();
  F(500, 34); g.fillStyle = '#fff3da'; g.fillText('Vračilo ni mogoče. Zabava je obvezna.', m, 990, 540);
  return c;
}
let list;
export const ticketCanvases = () => (list ||= TICKETS.map(drawTicket));

export function ticketDialog() {
  const d = document.querySelector('#tickets'), box = d.querySelector('.ticket-list');
  if (!box.children.length) ticketCanvases().forEach((c, i) => {
    const t = TICKETS[i], f = document.createElement('figure'), img = new Image(); img.src = c.toDataURL('image/png');
    img.alt = `Vozovnica ${t.no}. ${t.role}: ${t.name}. Sedež ${t.seat}, razred ${t.cls}. Balkan Road Trip 2027, odhod Sela pri Dobovi, 1.–8. maj 2027.`;
    const a = document.createElement('a'); a.href = img.src; a.download = `vozovnica-${t.no}.png`; a.className = 'btn small'; a.textContent = `Prenesi vozovnico ${t.no}`; f.append(img, a); box.append(f);
  });
  d.showModal();
}
