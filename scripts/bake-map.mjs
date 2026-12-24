// Pripravi podatke za reliefni zemljevid: višine (AWS Terrain Tiles) in meje (Natural Earth).
// Rezultat je že v public/map, zato je skripto treba pognati le ob spremembi območja.
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { PNG } from 'pngjs';
import { mesh } from 'topojson-client';
import { MAP } from '../src/data/geo.js';

const Z = 8, N = 2 ** Z;
const tx = (lon) => ((lon + 180) / 360) * N;
const ty = (lat) => { const r = (lat * Math.PI) / 180; return ((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * N; };
const tiles = new Map();
async function tile(x, y) {
  const k = `${x}/${y}`;
  if (!tiles.has(k)) {
    // curl upošteva sistemski proxy, vgrajeni fetch ga ne
    const buf = execFileSync('curl', ['-sSf', `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${k}.png`], { maxBuffer: 1e7 });
    tiles.set(k, PNG.sync.read(buf));
  }
  return tiles.get(k);
}
async function px(gx, gy) {
  const t = await tile(Math.floor(gx / 256), Math.floor(gy / 256));
  const i = ((gy % 256) * 256 + (gx % 256)) * 4;
  return t.data[i] * 256 + t.data[i + 1] + t.data[i + 2] / 256 - 32768;
}
const out = new Int16Array(MAP.nx * MAP.nz);
for (let j = 0; j < MAP.nz; j++) for (let i = 0; i < MAP.nx; i++) {
  const { lat, lon } = MAP.toGeo(-MAP.w / 2 + (i * MAP.w) / (MAP.nx - 1), -MAP.d / 2 + (j * MAP.d) / (MAP.nz - 1));
  const gx = Math.round(tx(lon) * 256), gy = Math.round(ty(lat) * 256);
  let s = 0;
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s += await px(gx + a, gy + b);
  out[j * MAP.nx + i] = Math.round(s / 4);
}
await mkdir('public/map', { recursive: true });
await writeFile('public/map/height.bin', Buffer.from(out.buffer));

const topo = JSON.parse(await readFile('node_modules/world-atlas/countries-10m.json'));
const lines = [];
for (const l of mesh(topo, topo.objects.countries, (a, b) => a !== b).coordinates) {
  let cur = [];
  const flush = () => { if (cur.length > 1) lines.push(cur); cur = []; };
  for (const [lon, lat] of l) {
    const p = MAP.toXZ(lat, lon);
    if (Math.abs(p.x) < MAP.w / 2 && Math.abs(p.z) < MAP.d / 2) cur.push([+p.x.toFixed(1), +p.z.toFixed(1)]); else flush();
  }
  flush();
}
await writeFile('public/map/borders.json', JSON.stringify(lines));
console.log('tiles', tiles.size, 'min', out.reduce((a, b) => Math.min(a, b)), 'max', out.reduce((a, b) => Math.max(a, b)), 'borders', lines.length);
