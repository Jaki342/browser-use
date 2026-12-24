import * as THREE from 'three';
import { curve, mesh, box, cyl, ball, canvasTexture, smooth } from './kit.js';
import { makePerson } from './characters.js';

// Hyundai i30 karavan v metrih (4,585 × 1,795 × 1,475). +x = naprej, +y = gor, +z = desno.
const FRONT = 1.385, REAR = -1.265, WHEEL_R = 0.325, ARCH_R = 0.39, X1 = 2.29, X0 = -2.295;

const yTop = curve([[-2.295, 0.72], [-2.27, 0.9], [-2.2, 1.0], [-2.1, 1.15], [-1.98, 1.335], [-1.9, 1.375], [-1.5, 1.42], [-0.9, 1.455], [-0.3, 1.465], [0.15, 1.445], [0.42, 1.385], [0.8, 1.19], [1.17, 0.995], [1.5, 0.945], [1.85, 0.87], [2.08, 0.79], [2.22, 0.7], [2.29, 0.6]]);
const yBelt = curve([[-2.295, 0.66], [-2.2, 0.88], [-2.05, 0.955], [-1.4, 0.955], [0, 0.915], [0.9, 0.885], [1.2, 0.88], [1.6, 0.835], [2.0, 0.75], [2.2, 0.62], [2.29, 0.54]]);
const halfW = curve([[-2.295, 0.7], [-2.24, 0.775], [-2.1, 0.835], [-1.8, 0.868], [-1.2, 0.888], [0, 0.885], [1.3, 0.888], [1.7, 0.868], [1.98, 0.81], [2.15, 0.725], [2.24, 0.64], [2.29, 0.55]]);
const N = 3.6;

function yMin(x) {
  for (const a of [FRONT, REAR]) { const d = Math.abs(x - a); if (d < ARCH_R) return WHEEL_R + Math.sqrt(ARCH_R ** 2 - d * d); }
  return 0.2;
}
const tumble = (h) => 1 - 0.44 * Math.max(0, h);
/** Polovična širina karoserije na višini y. */
function sideZ(x, y) {
  const w = halfW(x), b = yBelt(x), t = yTop(x);
  if (y <= b) {
    const low = Math.max(0, 0.5 - y);
    const crease = 0.016 * Math.exp(-(((y - (0.735 + x * -0.012)) / 0.045) ** 2));
    return w * (1 - 0.28 * low * low) - 0.02 * smooth(0.8, 1, y / b) + crease * smooth(2.2, 1.6, Math.abs(x)) - 0.012 * Math.exp(-(((y - 0.5) / 0.11) ** 2)) * smooth(1, 0.7, Math.abs(x + 0.06));
  }
  const u = Math.min(1, (y - b) / Math.max(0.001, t - b));
  return (w - 0.02) * (1 - u ** N) ** (1 / N) * tumble(y - b);
}
/** Višina zgornje ploskve pri dani širini z. */
function topY(x, z) {
  let lo = yBelt(x), hi = yTop(x); z = Math.abs(z);
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (sideZ(x, m) > z) lo = m; else hi = m; }
  return lo;
}
function endX(y, z, dir) {
  let a = dir > 0 ? 1.0 : -1.2, b = dir > 0 ? X1 : X0; z = Math.abs(z);
  const inside = (x) => y < yTop(x) && sideZ(x, y) > z;
  if (inside(b)) return b + dir * capBulge(z);
  for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (inside(m)) a = m; else b = m; }
  return a;
}
const capBulge = (z) => 0.035 * (1 - Math.min(1, z / 0.55) ** 2);

function grid(nu, nv, f, material, skip) {
  const pos = [], idx = [], uv = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); pos.push(p[0], p[1], p[2]); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    if (skip?.((i + 0.5) / nu, (j + 0.5) / nv)) continue;
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true; return m;
}

// Obroba stekel
const dloTop = (x) => Math.min(yTop(x) - 0.075 - 0.02 * smooth(0.3, 0.9, x), 0.96 + (x + 2.02) * 1.15);
const dloBot = (x) => yBelt(x) + 0.03;
const DLO = [-1.98, 0.98];
const wsX = [0.4, 1.12];
const wsZ = (x) => sideZ(x, (yBelt(x) + yTop(x)) / 2) * 0.9;

export function makeCar({ passengers = true } = {}) {
  const car = new THREE.Group(), body = new THREE.Group(); car.add(body);
  const paint = new THREE.MeshPhysicalMaterial({ color: '#6c442b', metalness: 0.64, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide, envMapIntensity: 1.25 });
  const black = new THREE.MeshStandardMaterial({ color: '#0b0c0e', roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide });
  const matte = new THREE.MeshStandardMaterial({ color: '#15161a', roughness: 0.8, side: THREE.DoubleSide });
  const chrome = new THREE.MeshStandardMaterial({ color: '#e8e6e0', roughness: 0.18, metalness: 1, side: THREE.DoubleSide });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#1b2a30', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
  const lamp = new THREE.MeshStandardMaterial({ color: '#f6fbff', emissive: '#fff3d0', emissiveIntensity: 0.9, roughness: 0.15, side: THREE.DoubleSide });
  const lampGlass = new THREE.MeshStandardMaterial({ color: '#39424a', roughness: 0.08, metalness: 0.7, side: THREE.DoubleSide });
  const red = new THREE.MeshStandardMaterial({ color: '#a80f14', emissive: '#ff1a12', emissiveIntensity: 0.55, roughness: 0.2, side: THREE.DoubleSide });

  // Lupina: vzdolžni prerezi od praga čez streho na drugo stran
  const xs = []; for (let i = 0; i <= 150; i++) xs.push(X0 + ((X1 - X0) * i) / 150);
  for (const a of [FRONT, REAR]) for (const s of [-1, 1]) xs.push(a + s * (ARCH_R - 0.0005), a + s * (ARCH_R + 0.0005), a + s * ARCH_R * 0.97);
  xs.push(2.25, 2.27, 2.28, -2.285, -2.275); xs.sort((a, b) => a - b);
  const nu = xs.length - 1, SIDE = 20, UP = 36, nv = 2 * (SIDE + UP);
  const surf = (x, j) => {
    const m = nv / 2, s = j <= m ? 1 : -1, k = j <= m ? j : nv - j;
    const b = yBelt(x);
    if (k <= SIDE) { const y = yMin(x) + (b - yMin(x)) * (k / SIDE); return [x, y, s * sideZ(x, y)]; }
    const phi = ((k - SIDE) / UP) * Math.PI * 0.5, g = yTop(x) - b;
    const y = b + g * Math.sin(phi) ** (2 / N) , z = (halfW(x) - 0.02) * Math.max(0, Math.cos(phi)) ** (2 / N) * tumble(y - b);
    return [x, y, s * z];
  };
  const hole = (x, y, z) => {
    if (x > DLO[0] && x < DLO[1] && y > dloBot(x) + 0.035 && y < dloTop(x) - 0.03 && Math.abs(z) > sideZ(x, y) - 0.02 && Math.abs(z) > 0.45) return true;
    return x > wsX[0] + 0.05 && x < wsX[1] - 0.07 && Math.abs(z) < wsZ(x) - 0.05 && y > yBelt(x) + 0.05;
  };
  body.add(grid(nu, nv, (u, v) => surf(xs[Math.round(u * nu)], Math.round(v * nv)), paint, (u, v) => {
    const i = Math.floor(u * nu), j = Math.floor(v * nv), p = surf(xs[i], j), q = surf(xs[i + 1], j + 1);
    return hole((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
  }));
  // Zaprt nos in zadek
  for (const [x, dir] of [[X1, 1], [X0, -1]]) body.add(grid(16, 14, (u, v) => {
    const y = 0.2 + (yTop(x) - 0.2) * v, z = (u * 2 - 1) * sideZ(x, Math.min(y, yTop(x) - 1e-4));
    return [x + dir * capBulge(z), y, z];
  }, paint));

  // Nalepke na ploskev: med krivuljama lo(a) in hi(a)
  const side = (x0, x1, lo, hi, m, off = 0.005, n = 40) => { for (const s of [1, -1]) body.add(grid(n, 5, (u, v) => { const x = x0 + (x1 - x0) * u, l = lo(x), y = l + Math.max(0, hi(x) - l) * v; return [x, y, s * (sideZ(x, y) + off)]; }, m)); };
  const end = (dir, z0, z1, lo, hi, m, off = 0.007, mirror = true, n = 24, nv2 = 6) => { for (const s of mirror ? [1, -1] : [1]) body.add(grid(n, nv2, (u, v) => { const z = z0 + (z1 - z0) * u, l = lo(z), y = l + Math.max(0, hi(z) - l) * v; return [endX(y, z, dir) + dir * off, y, s * z]; }, m)); };
  const k = (v) => () => v;

  // Stranska stekla, stebrički in kromirana letvica
  side(...DLO, dloBot, dloTop, glass, 0.004, 80);
  side(...DLO, dloBot, (x) => Math.min(dloTop(x), dloBot(x) + 0.05), black, 0.006, 80);
  side(...DLO, (x) => Math.max(dloBot(x), dloTop(x) - 0.045), dloTop, black, 0.006, 80);
  for (const [a, b] of [[-0.03, 0.09], [-1.04, -0.94], [0.72, 0.79]]) side(a, b, dloBot, dloTop, black, 0.008, 4);
  side(-1.98, -1.68, dloBot, dloTop, black, 0.007, 12);
  side(DLO[0] - 0.01, 0.99, (x) => dloBot(x) - 0.018, dloBot, chrome, 0.009, 80);
  // Vetrobransko steklo z obrobo
  const top = (x0, x1, za, zb, m, off, nx = 20, nz = 24) => body.add(grid(nx, nz, (u, v) => { const x = x0 + (x1 - x0) * u, z = za(x) + (zb(x) - za(x)) * v; return [x + off * 0.4, topY(x, z) + off, z]; }, m));
  top(...wsX, (x) => -wsZ(x), wsZ, glass, 0.004);
  top(wsX[0], wsX[0] + 0.07, (x) => -wsZ(x), wsZ, black, 0.007, 4);
  top(wsX[1] - 0.1, wsX[1] + 0.05, (x) => -wsZ(x), wsZ, black, 0.007, 6);
  for (const s of [1, -1]) top(...wsX, (x) => s * (wsZ(x) - 0.075), (x) => s * wsZ(x), black, 0.007, 20, 4);
  // Panoramska streha
  top(-0.75, 0.22, k(-0.46), k(0.46), new THREE.MeshPhysicalMaterial({ color: '#10161a', roughness: 0.06, metalness: 0.4, side: THREE.DoubleSide }), 0.005, 14, 16);

  // Prednji del: kaskadna maska, žarometi, dnevne luči, odbijač
  const mesh2 = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide, map: canvasTexture(256, 128, (c, w, h) => { c.fillStyle = '#08090b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#6d7074'; c.lineWidth = 2.5; for (let i = -10; i < 30; i++) { c.beginPath(); c.moveTo(i * 14, 0); c.lineTo(i * 14 + 64, h); c.moveTo(i * 14 + 64, 0); c.lineTo(i * 14, h); c.stroke(); } }) });
  const gHi = (z) => 0.6 - 0.035 * smooth(0.36, 0.5, Math.abs(z)), gLo = (z) => 0.335 + 0.2 * smooth(0.3, 0.52, Math.abs(z));
  end(1, -0.53, 0.53, (z) => gLo(z) - 0.014, (z) => gHi(z) + 0.016, chrome, 0.006, false, 40);
  end(1, -0.505, 0.505, gLo, gHi, mesh2, 0.012, false, 40);
  end(1, 0.5, 0.795, (z) => 0.58 + 0.1 * (z - 0.5), (z) => 0.665 + 0.17 * (z - 0.5), lampGlass, 0.008);
  end(1, 0.53, 0.6, k(0.603), k(0.655), lamp, 0.014); end(1, 0.645, 0.71, k(0.615), k(0.668), lamp, 0.014);
  end(1, 0.5, 0.79, (z) => 0.665 + 0.17 * (z - 0.5), (z) => 0.679 + 0.17 * (z - 0.5), lamp, 0.012);
  end(1, -0.6, 0.6, k(0.215), k(0.295), matte, 0.01, false);
  end(1, 0.58, 0.72, (z) => 0.31, (z) => 0.45, matte, 0.008); end(1, 0.625, 0.66, k(0.33), k(0.43), lamp, 0.014);
  // Značka
  const badge = (x, y) => { const g = new THREE.Group(); const ring = mesh(new THREE.TorusGeometry(0.052, 0.008, 8, 28), chrome, 0, 0, 0, g); ring.scale.set(1.35, 0.75, 1); for (const s of [-1, 1]) mesh(box(0.012, 0.055, 0.008), chrome, s * 0.021, 0, 0, g).rotation.z = -0.3; mesh(box(0.045, 0.01, 0.008), chrome, 0, 0, 0, g).rotation.z = 0.25; g.position.set(x, y, 0); g.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2; body.add(g); };
  badge(endX(0.645, 0, 1) + 0.012, 0.645); badge(endX(0.93, 0, -1) - 0.012, 0.93);
  // Tablice
  const plate = canvasTexture(512, 112, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1c7a36'; c.lineWidth = 9; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#1b3fa0'; c.fillRect(10, 10, 44, h - 20); c.fillStyle = '#fff'; c.font = 'bold 26px sans-serif'; c.fillText('SLO', 9, 96, 44); c.fillStyle = '#111'; c.font = 'bold 82px sans-serif'; c.fillText('KK ČEVAP', 70, 88, 425); });
  const pm = new THREE.MeshStandardMaterial({ map: plate, roughness: 0.5 });
  for (const [x, y, r] of [[X1 + 0.06, 0.4, 1], [X0 - 0.045, 0.62, -1]]) { const p = mesh(new THREE.PlaneGeometry(0.52, 0.113), pm, x, y, 0, body); p.rotation.y = (r * Math.PI) / 2; }

  // Zadek: steklo prtljažnika, spojler, LED-luči, odbijač
  end(-1, -0.58, 0.58, k(1.0), (z) => 1.3 - 0.1 * (z / 0.58) ** 4, black, 0.006, false, 30, 10);
  end(-1, 0.46, 0.8, (z) => 0.79 + 0.03 * smooth(0.6, 0.46, z), (z) => 0.915, red, 0.01);
  end(-1, 0.5, 0.78, k(0.845), k(0.862), lamp, 0.014);
  end(-1, -0.66, 0.66, k(0.215), k(0.36), matte, 0.008, false); end(-1, 0.5, 0.66, k(0.41), k(0.44), red, 0.01);
  side(-2.24, -1.99, k(0.8), (x) => 0.8 + 0.105 * smooth(-1.98, -2.12, x), red, 0.007, 10);
  { const sp = mesh(box(0.17, 0.025, 0.96), paint, -2.0, 1.352, 0, body); sp.rotation.z = 0.1; const br = mesh(box(0.012, 0.014, 0.34), red, -2.088, 1.343, 0, body); br.castShadow = false; }
  for (const s of [-1, 1]) { const p = mesh(cyl(0.035, 0.035, 0.12, 14), chrome, -2.27, 0.24, s * 0.5, body); p.rotation.z = Math.PI / 2; }

  // Prag, reže vrat, kljuke, lok blatnika
  side(REAR + ARCH_R + 0.01, FRONT - ARCH_R - 0.01, k(0.2), k(0.275), matte, 0.006);
  const line = (pts) => { for (const s of [1, -1]) { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, s * (sideZ(x, y) + 0.001))), false, 'catmullrom', 0.1); mesh(new THREE.TubeGeometry(c, 40, 0.0042, 5), matte, 0, 0, 0, body).castShadow = false; } };
  const vline = (f, y0, y1) => line(Array.from({ length: 12 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / 11; return [f(y), y]; }));
  vline((y) => 0.965 - 0.05 * (0.9 - y), 0.29, 0.9); vline(() => 0.03, 0.29, 0.93); vline((y) => (y < 0.73 ? -0.84 - 0.14 * smooth(0.4, 0.73, y) : -0.99), 0.29, 0.95);
  line(Array.from({ length: 20 }, (_, i) => [-0.84 + (1.77 * i) / 19, 0.29]));
  for (const s of [1, -1]) {
    for (const x of [0.18, -0.8]) { const h = mesh(new THREE.CapsuleGeometry(0.013, 0.15, 4, 8), paint, x, 0.8, s * (sideZ(x, 0.8) + 0.018), body); h.rotation.z = Math.PI / 2; }
    const m = mesh(ball(0.1), paint, 0.86, 0.985, s * 0.985, body); m.scale.set(0.75, 0.68, 1.1);
    const g = mesh(cyl(0.062, 0.062, 0.01), chrome, 0.79, 0.985, s * 0.99, body); g.rotation.z = Math.PI / 2; g.scale.z = 1.3;
    mesh(box(0.06, 0.03, 0.16), black, 0.87, 0.935, s * 0.9, body);
    // Strešni nosilci
    const rail = new THREE.CatmullRomCurve3([[-1.75, 0], [-1.62, 0.045], [-0.7, 0.05], [0.05, 0.045], [0.2, 0]].map(([x, h]) => new THREE.Vector3(x, topY(x, 0.565) + h, s * 0.565)));
    mesh(new THREE.TubeGeometry(rail, 40, 0.014, 8), chrome, 0, 0, 0, body);
    for (const a of [FRONT, REAR]) {
      const lip = mesh(new THREE.TorusGeometry(ARCH_R + 0.004, 0.013, 6, 40, Math.PI), paint, a, WHEEL_R, s * 0.878, body); lip.scale.z = 0.7;
      const liner = mesh(new THREE.CylinderGeometry(ARCH_R, ARCH_R, 0.32, 30, 1, true, -Math.PI / 2, Math.PI), matte, a, WHEEL_R, s * 0.7, body); liner.rotation.x = -Math.PI / 2;
      mesh(new THREE.CircleGeometry(ARCH_R, 30, 0, Math.PI), matte, a, WHEEL_R, s * 0.55, body).castShadow = false;
    }
  }
  mesh(box(4.2, 0.2, 1.1), matte, 0, 0.32, 0, body); mesh(box(2.0, 0.12, 1.6), matte, 0.06, 0.27, 0, body);
  { const fin = mesh(new THREE.ConeGeometry(0.05, 0.06, 4), paint, -1.62, 1.435, 0, body); fin.scale.set(1.6, 1, 0.35); }

  // Notranjost in potniki
  const beige = new THREE.MeshStandardMaterial({ color: '#b99a74', roughness: 0.8 });
  for (const [x, z] of [[0.05, 0.37], [0.05, -0.37], [-0.85, 0.37], [-0.85, -0.37]]) {
    const b = mesh(new THREE.CapsuleGeometry(0.17, 0.36, 4, 10), beige, x - 0.2, 0.75, z, body); b.scale.set(0.5, 1, 1.25); b.rotation.z = 0.16;
    mesh(box(0.48, 0.16, 0.46), beige, x + 0.02, 0.5, z, body); mesh(ball(0.1), beige, x - 0.27, 1.13, z, body).scale.set(0.5, 0.8, 1.2);
  }
  mesh(box(0.35, 0.22, 1.4), matte, 0.88, 0.8, 0, body);
  { const w = mesh(new THREE.TorusGeometry(0.17, 0.018, 8, 24), black, 0.6, 0.87, -0.37, body); w.rotation.set(0, Math.PI / 2, 0); w.rotation.z = 0; }
  const people = [];
  if (passengers) for (const [who, x, z] of [['jakob', 0.08, -0.37], ['nika', 0.08, 0.37], ['bostjan', -0.8, -0.37], ['andrejka', -0.8, 0.37]]) {
    const p = makePerson(who, { bust: true }); p.position.set(x, 0.6, z); p.rotation.y = Math.PI / 2; p.scale.setScalar(0.72); body.add(p); people.push(p);
  }
  for (const [c, x, y, z, w, h, d] of [['#9c2f2a', -1.55, 0.74, 0.27, 0.3, 0.4, 0.46], ['#2b6b6a', -1.55, 0.74, -0.26, 0.3, 0.4, 0.44], ['#d9a441', -1.82, 0.68, 0, 0.18, 0.34, 0.6]]) mesh(box(w, h, d), c, x, y, z, body);

  // Kolesa
  const tyre = new THREE.MeshStandardMaterial({ color: '#131316', roughness: 0.9 });
  const alloy = new THREE.MeshStandardMaterial({ color: '#d5d8dc', roughness: 0.25, metalness: 0.9 });
  const prof = [[0.215, -0.1], [0.3, -0.105], [0.32, -0.085], [0.325, 0], [0.32, 0.085], [0.3, 0.105], [0.215, 0.1]].map(([a, b]) => new THREE.Vector2(a, b));
  const tyreG = new THREE.LatheGeometry(prof, 40), rimG = new THREE.TorusGeometry(0.215, 0.014, 8, 40);
  const wheels = [];
  for (const [x, s] of [[FRONT, 1], [FRONT, -1], [REAR, 1], [REAR, -1]]) {
    const w = new THREE.Group(); w.position.set(x, WHEEL_R, s * 0.775);
    const spin = new THREE.Group(); w.add(spin);
    mesh(tyreG, tyre, 0, 0, 0, spin).rotation.x = Math.PI / 2;
    mesh(cyl(0.215, 0.215, 0.1, 32), black, 0, 0, -s * 0.02, spin).rotation.x = Math.PI / 2;
    mesh(cyl(0.15, 0.15, 0.02, 28), chrome, 0, 0, s * 0.036, spin).rotation.x = Math.PI / 2;
    mesh(rimG, alloy, 0, 0, s * 0.085, spin);
    for (let i = 0; i < 5; i++) for (const o of [-0.13, 0.13]) { const a = (i / 5) * Math.PI * 2 + o; const sp = mesh(box(0.19, 0.022, 0.022), alloy, Math.cos(a) * 0.118, Math.sin(a) * 0.118, s * 0.078, spin); sp.rotation.z = a - o * 0.9; }
    mesh(cyl(0.045, 0.045, 0.05, 20), alloy, 0, 0, s * 0.07, spin).rotation.x = Math.PI / 2;
    car.add(w); wheels.push({ w, spin, front: x > 0 });
  }

  /** dist = prevožena pot, t = čas, steer = zasuk volana, move = 0…1 */
  car.userData.update = (dist, t, steer = 0, move = 1) => {
    for (const { w, spin, front } of wheels) { spin.rotation.z = -dist; if (front) w.rotation.y = steer; }
    body.position.y = Math.sin(t * 9) * 0.008 * move + Math.sin(t * 5.3) * 0.007 * move;
    body.rotation.x = Math.sin(t * 2.6) * 0.012 * move + steer * 0.06; body.rotation.z = Math.sin(t * 3.7) * 0.006 * move;
    people.forEach((p, i) => p.userData.laugh(t + i * 1.7));
  };
  car.userData.seated = (v) => people.forEach((p) => (p.visible = v));
  car.userData.lights = (on) => { lamp.emissiveIntensity = on ? 3 : 0.9; red.emissiveIntensity = on ? 1.3 : 0.55; };
  car.userData.paint = paint;
  return car;
}
