import * as THREE from 'three';
import { BORDERS } from '../data/trip.js';
import { MAP, PLACES, LEGS, RIVERS, COUNTRIES } from '../data/geo.js';
import { clamp, smooth, rng, box, canvasTexture, lerp } from './kit.js';

const { w: W, d: D, nx: NX, nz: NZ } = MAP;
export const CAR_SCALE = 0.62;
const SITE_R = 6.6;
const elev = (m) => (m <= 0 ? Math.max(-3, m * 0.012 - 0.35) : 0.12 + m * 0.0078);

const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.1)*.3+vn(p*4.3)*.2; }`;

export async function makeMap(quality) {
  const base = import.meta.env.BASE_URL;
  const [buf, borders] = await Promise.all([fetch(base + 'map/height.bin').then((r) => r.arrayBuffer()), fetch(base + 'map/borders.json').then((r) => r.json())]);
  const raw = new Int16Array(buf), H = new Float32Array(NX * NZ);
  for (let i = 0; i < H.length; i++) H[i] = elev(raw[i]);
  const blurred = blur(blur(H, 3), 3);
  const idx = (x, z) => [clamp(((x + W / 2) / W) * (NX - 1), 0, NX - 1.001), clamp(((z + D / 2) / D) * (NZ - 1), 0, NZ - 1.001)];
  const sample = (F, x, z) => {
    const [u, v] = idx(x, z), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * NX + i;
    const h00 = F[k], h10 = F[k + 1], h01 = F[k + NX], h11 = F[k + NX + 1];
    return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
  };
  const height = (x, z) => sample(H, x, z);

  // Poti: vsaka etapa je krivulja, enakomerno vzorčena
  const legs = LEGS.map(({ from, to, pts }) => {
    const v = pts.map(([a, b]) => { const p = MAP.toXZ(a, b); return new THREE.Vector3(p.x, 0, p.z); });
    const c = new THREE.CatmullRomCurve3(v, false, 'centripetal'), n = Math.ceil(c.getLength() / 0.5);
    const P = c.getSpacedPoints(n).map((p) => ({ x: p.x + 0.7 * Math.sin(p.x * 0.33 + p.z * 0.21), z: p.z + 0.7 * Math.sin(p.z * 0.37 - p.x * 0.18) }));
    let len = 0; P[0].s = 0;
    for (let i = 1; i < P.length; i++) { len += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); P[i].s = len; }
    return { from, to, P, len };
  });
  const road = legs.flatMap((l) => l.P);
  const rivers = RIVERS.map((r) => { const c = new THREE.CatmullRomCurve3(r.map(([a, b]) => { const p = MAP.toXZ(a, b); return new THREE.Vector3(p.x, 0, p.z); }), false, 'centripetal'); return c.getSpacedPoints(Math.ceil(c.getLength() / 0.7)).map((p) => ({ x: p.x + Math.sin(p.z * 0.5) * 0.5, z: p.z + Math.sin(p.x * 0.6) * 0.5 })); });

  // Zgladi teren pod reko in cesto
  const carve = (pts, r0, r1, level) => {
    const dist = new Map();
    for (const p of pts) {
      const [u, v] = idx(p.x, p.z);
      for (let j = Math.max(0, Math.floor(v - r1)); j <= Math.min(NZ - 1, v + r1 + 1); j++) for (let i = Math.max(0, Math.floor(u - r1)); i <= Math.min(NX - 1, u + r1 + 1); i++) {
        const k = j * NX + i, d = Math.hypot(i - u, j - v); if (d < r1 && d < (dist.get(k) ?? 99)) dist.set(k, d);
      }
    }
    for (const [k, d] of dist) H[k] = lerp(level(k), H[k], smooth(r0, r1, d));
  };
  for (const r of rivers) carve(r, 1.2, 4, (k) => Math.max(0.1, blurred[k] - 0.25));
  carve(road, 2, 5.5, (k) => Math.max(0.3, blurred[k]));

  // Prizorišča: ob cesti, na strani z več prostora
  const sites = {};
  for (const [name, [lat, lon]] of Object.entries(PLACES)) {
    const into = legs.find((l) => l.to === name), out = legs.find((l) => l.from === name);
    const P = into.P, e = P[P.length - 1], q = P[P.length - 8], ang = Math.atan2(e.z - q.z, e.x - q.x);
    let best;
    for (const s of [1, -1]) {
      const nx = -Math.sin(ang) * s, nz = Math.cos(ang) * s, x = e.x + nx * 7.4, z = e.z + nz * 7.4;
      let sc = Infinity; for (const p of road) sc = Math.min(sc, Math.hypot(p.x - x, p.z - z));
      for (const o of Object.values(sites)) sc = Math.min(sc, Math.hypot(o.x - x, o.z - z) - 7);
      if (!best || sc > best.sc) best = { sc, x, z, yaw: Math.atan2(-nx, -nz), road: { x: e.x, z: e.z } };
    }
    best.y = Math.max(0.35, sample(H, e.x, e.z));
    sites[name] = best;
  }
  // Sosednja prizorišča naj bodo na isti višini
  for (let r = 0; r < 3; r++) for (const a of Object.values(sites)) for (const b of Object.values(sites)) if (Math.hypot(a.x - b.x, a.z - b.z) < 30) a.y = b.y = Math.min(a.y, b.y);
  // Prost pogled za kamero pred vsakim prizoriščem
  const front = (s, x, z) => { const a = x - s.x, b = z - s.z, c = Math.cos(s.yaw), n = Math.sin(s.yaw); return { lx: Math.abs(a * c - b * n), lz: a * n + b * c }; };
  for (const s of Object.values(sites)) for (let j = -26; j <= 26; j++) for (let i = -26; i <= 26; i++) {
    const [u, v] = idx(s.x, s.z), I = Math.round(u) + i, J = Math.round(v) + j; if (I < 0 || J < 0 || I >= NX || J >= NZ) continue;
    const { lx, lz } = front(s, -W / 2 + I, -D / 2 + J), w = (1 - smooth(12, 17, lx)) * smooth(1, 5, lz) * (1 - smooth(19, 25, lz)), k = J * NX + I; if (w > 0) H[k] = lerp(H[k], Math.min(H[k], s.y + 0.25), w);
  }
  for (const s of Object.values(sites)) {
    const [u, v] = idx(s.x, s.z);
    for (let j = Math.floor(v - 11); j <= v + 11; j++) for (let i = Math.floor(u - 11); i <= u + 11; i++) {
      if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
      const k = j * NX + i; H[k] = lerp(s.y, H[k], smooth(SITE_R, 10.5, Math.hypot(i - u, j - v)));
    }
  }

  // Mejni prehodi: raven prostor ob cesti
  const gates = BORDERS.map((b) => {
    const { P } = legs[b.leg], g = MAP.toXZ(...b.at); let k = 0, m = Infinity; P.forEach((p, i) => { const d = Math.hypot(p.x - g.x, p.z - g.z); if (d < m) { m = d; k = i; } });
    const a = P[Math.max(0, k - 4)], c = P[Math.min(P.length - 1, k + 4)], dir = Math.atan2(-(c.z - a.z), c.x - a.x), p = P[k], y = Math.max(0.35, sample(H, p.x, p.z)), [u, v] = idx(p.x, p.z);
    for (let j = Math.floor(v - 9); j <= v + 9; j++) for (let i = Math.floor(u - 9); i <= u + 9; i++) { if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const q = j * NX + i; H[q] = lerp(y, H[q], smooth(4.5, 9, Math.hypot(i - u, j - v))); }
    return { x: p.x, y, z: p.z, s: p.s, dir, yaw: Math.atan2(-Math.cos(dir), Math.sin(dir)) };
  });

  const group = new THREE.Group(), U = { time: { value: 0 }, reveal: { value: 1 }, wide: { value: 0.01 }, day: { value: 1 } };
  group.add(terrain(H, U)); group.add(sea(U));

  // Trakovi: cesta, reke, črta poti
  const ribbon = (pts, half, lift, nW = 4) => {
    const pos = [], uv = [], ix = [], nrm = []; let s = 0;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L;
      if (i) s += Math.hypot(p.x - a.x, p.z - a.z);
      for (let j = 0; j <= nW; j++) { const o = (j / nW) * 2 - 1, x = p.x + nx * o * half, z = p.z + nz * o * half; pos.push(x, height(x, z) + lift, z); nrm.push(nx * o, 0, nz * o); uv.push(j / nW, s); }
      if (i) for (let j = 0; j < nW; j++) { const c = i * (nW + 1) + j, d = c - nW - 1; ix.push(d, d + 1, c + 1, d, c + 1, c); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('side', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  };
  const asphalt = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, map: roadTexture() });
  for (const [i, l] of legs.entries()) { const m = new THREE.Mesh(ribbon(l.P, 1.05, 0.08 + i * 0.0025), asphalt); m.receiveShadow = true; group.add(m); }
  const water = new THREE.MeshStandardMaterial({ color: '#2aa79b', roughness: 0.12, metalness: 0.1, side: THREE.DoubleSide });
  water.onBeforeCompile = (s) => {
    s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vR; uniform float uT;${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>\nfloat st=vn(vec2(vR.x*7.,vR.y*1.3-uT*1.6)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.97,.94),smoothstep(.68,.95,st)*.75);`);
  };
  for (const r of rivers) { const m = new THREE.Mesh(ribbon(r, 0.75, 0.05, 2), water); m.receiveShadow = true; group.add(m); }

  // Rdeča nit potovanja, vidna z višine
  let total = 0; const all = [];
  for (const l of legs) { l.start = total; all.push(...l.P); total += l.len; }
  const lineMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { w: U.wide, r: U.reveal, total: { value: total } },
    vertexShader: 'attribute vec3 side; uniform float w; varying vec2 vR; void main(){ vR=uv; vec3 p=position+side*w; p.y+=w*.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: 'uniform float w,r,total; varying vec2 vR; void main(){ if(vR.y>r*total) discard; float e=abs(vR.x*2.-1.); vec3 c=mix(vec3(.72,.10,.08),vec3(1.,.93,.78),step(.68,e)); gl_FragColor=vec4(c,smoothstep(.25,.9,w)); }' });
  const line = new THREE.Mesh(ribbon(all, 0.02, 0.35, 2), lineMat); line.renderOrder = 3; group.add(line);

  // Državne meje
  const borderMat = new THREE.LineDashedMaterial({ color: '#fff3d9', dashSize: 2.4, gapSize: 1.6, transparent: true, opacity: 0.8 });
  for (const b of borders) { const g = new THREE.BufferGeometry().setFromPoints(b.map(([x, z]) => new THREE.Vector3(x, Math.max(0, height(x, z)) + 0.5, z))); const l = new THREE.Line(g, borderMat); l.computeLineDistances(); group.add(l); }

  const near = (x, z, list, r) => list.some((s) => Math.hypot(s.x - x, s.z - z) < r);
  const siteList = [...Object.values(sites), ...gates];
  const vegetation = plant({ front, legs, height, siteList, near, quality, U, roadHash: hash(road), riverHash: hash(rivers.flat()) }); group.add(vegetation.group);
  const labels = makeLabels(sites, height); group.add(labels.group);

  return {
    group, legs, sites, gates, height, total, U,
    /** Položaj avta na etapi: u ∈ [0,1] */
    pose(leg, u) {
      const at = (s) => { const P = leg.P; s = clamp(s, 0, leg.len); let lo = 0, hi = P.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].s <= s) lo = m; else hi = m; } const t = (s - P[lo].s) / (P[hi].s - P[lo].s || 1); return { x: lerp(P[lo].x, P[hi].x, t), z: lerp(P[lo].z, P[hi].z, t) }; };
      const s = u * leg.len, p = at(s), f = at(s + 0.8), b = at(s - 0.8);
      const wide = at(s + 11), back = at(s - 11);
      const yaw = Math.atan2(-(f.z - b.z), f.x - b.x), hf = height(f.x, f.z), hb = height(b.x, b.z);
      const y2 = Math.atan2(-(at(s + 3).z - at(s + 1.4).z), at(s + 3).x - at(s + 1.4).x);
      let steer = y2 - yaw; steer = Math.atan2(Math.sin(steer), Math.cos(steer));
      return { x: p.x, z: p.z, y: height(p.x, p.z) + 0.1, yaw, pitch: Math.atan2(hf - hb, Math.hypot(f.x - b.x, f.z - b.z)), broad: Math.atan2(-(wide.z - back.z), wide.x - back.x), dist: s, steer: clamp(steer, -0.45, 0.45) };
    },
    update(t, cam, alt, active) { U.time.value = t; U.wide.value = clamp(alt * 0.0075, 0.01, 2.4); borderMat.opacity = smooth(25, 60, alt) * 0.8; borderMat.visible = alt > 25; vegetation.update(cam); labels.update(alt, active); },
  };
}

function blur(F, r) {
  const out = new Float32Array(F.length), tmp = new Float32Array(F.length);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const q = i + k; if (q >= 0 && q < NX) { s += F[j * NX + q]; n++; } } tmp[j * NX + i] = s / n; }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const q = j + k; if (q >= 0 && q < NZ) { s += tmp[q * NX + i]; n++; } } out[j * NX + i] = s / n; }
  return out;
}

function terrain(H, U) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ roughness: 0.96 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vN;${NOISE}`).replace('#include <color_fragment>', `
      float n=fbm(vW.xz*.16), f=fbm(vW.xz*1.7), ff=vn(vW.xz*9.); float h=vW.y+(n-.5)*2.4; float sl=1.-normalize(vN).y;
      float south=smoothstep(60.,170.,vW.z);
      vec3 low=mix(vec3(.30,.47,.13),vec3(.47,.58,.20),n); low=mix(low,vec3(.62,.62,.30),smoothstep(.6,.75,f)*.45);
      low=mix(low,vec3(.50,.53,.27),south*.6);
      vec3 forest=mix(vec3(.13,.30,.12),vec3(.22,.40,.15),f); vec3 alp=mix(vec3(.45,.52,.26),vec3(.58,.58,.38),f); vec3 rock=mix(vec3(.55,.53,.49),vec3(.76,.74,.69),f);
      vec3 c=mix(low,forest,smoothstep(1.6,4.6,h)*.85); c=mix(c,alp,smoothstep(8.6,11.5,h)); 
      c=mix(c,rock,smoothstep(.24,.5,sl+(f-.5)*.14+south*.09)); c=mix(c,vec3(.96,.97,1.),smoothstep(13.2,14.8,h+(f-.5)*2.)*smoothstep(.6,.3,sl));
      c=mix(vec3(.84,.77,.58),c,smoothstep(.12,.34,vW.y+(f-.5)*.12)); c=mix(vec3(.10,.42,.45),c,smoothstep(-.7,.05,vW.y));
      c=pow(c,vec3(1.45)); diffuseColor.rgb=c*(.9+.2*ff);`).replace('#include <fog_fragment>', `#include <fog_fragment>
      vec2 ed=vec2(${(W/2).toFixed(1)},${(D/2).toFixed(1)})-abs(vW.xz); gl_FragColor.rgb=mix(vec3(.737,.839,.875),gl_FragColor.rgb,smoothstep(2.,46.,min(ed.x,ed.y)+(fbm(vW.xz*.05)-.5)*22.));`);
  };
  const pos = new Float32Array(NX * NZ * 3), nor = new Float32Array(NX * NZ * 3), sx = W / (NX - 1), sz = D / (NZ - 1);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i; pos.set([-W / 2 + i * sx, H[k], -D / 2 + j * sz], k * 3);
    const a = H[k + (i < NX - 1 ? 1 : 0)] - H[k - (i ? 1 : 0)], b = H[k + (j < NZ - 1 ? NX : 0)] - H[k - (j ? NX : 0)], L = Math.hypot(a, b, 2); nor.set([-a / L, 2 / L, -b / L], k * 3);
  }
  const P = new THREE.BufferAttribute(pos, 3), N = new THREE.BufferAttribute(nor, 3), C = 6;
  for (let cj = 0; cj < C; cj++) for (let ci = 0; ci < C; ci++) {
    const i0 = Math.floor(((NX - 1) * ci) / C), i1 = Math.floor(((NX - 1) * (ci + 1)) / C), j0 = Math.floor(((NZ - 1) * cj) / C), j1 = Math.floor(((NZ - 1) * (cj + 1)) / C), ix = [];
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1; ix.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', P); geo.setAttribute('normal', N); geo.setIndex(ix);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(-W / 2 + ((i0 + i1) / 2) * sx, 8, -D / 2 + ((j0 + j1) / 2) * sz), Math.hypot((i1 - i0) * sx, (j1 - j0) * sz) / 2 + 14);
    const me = new THREE.Mesh(geo, m); me.receiveShadow = true; g.add(me);
  }
  return g;
}

function sea(U) {
  const m = new THREE.MeshStandardMaterial({ color: '#1f8a98', roughness: 0.16, metalness: 0.15, transparent: true, opacity: 0.86 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vR; uniform float uT;${NOISE}`).replace('#include <color_fragment>', '#include <color_fragment>\nfloat q=fbm(vR*.9+vec2(uT*.25,uT*.12)); diffuseColor.rgb+=vec3(.35)*smoothstep(.70,.80,q); diffuseColor.rgb*=.85+.3*fbm(vR*.03);').replace('#include <fog_fragment>', `#include <fog_fragment>\nvec2 ed=vec2(${(W/2).toFixed(1)},${(D/2).toFixed(1)})-abs(vR); gl_FragColor.rgb=mix(vec3(.737,.839,.875),gl_FragColor.rgb,smoothstep(2.,46.,min(ed.x,ed.y)));`);
  };
  const s = new THREE.Mesh(new THREE.PlaneGeometry(W, D), m); s.rotation.x = -Math.PI / 2; s.position.y = -0.02; s.receiveShadow = true; const g = new THREE.Group(), o = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshBasicMaterial({ color: '#bcd6df', toneMapped: false })); o.rotation.x = -Math.PI / 2; o.position.y = -3.3; g.add(s, o); return g;
}

function roadTexture() {
  const t = canvasTexture(128, 256, (c, w, h) => {
    c.fillStyle = '#4b4a4d'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${i % 2 ? 255 : 0},${i % 2 ? 250 : 0},${i % 2 ? 235 : 0},.05)`; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    c.fillStyle = '#f3ead6'; c.fillRect(6, 0, 4, h); c.fillRect(w - 10, 0, 4, h); c.fillRect(w / 2 - 2.5, 0, 5, h * 0.55);
  }); t.wrapT = THREE.RepeatWrapping; t.repeat.y = 0.5; return t;
}

function hash(pts) { const S = new Map(); for (const p of pts) { const k = `${Math.floor(p.x / 4)},${Math.floor(p.z / 4)}`; if (!S.has(k)) S.set(k, []); S.get(k).push(p); } return (x, z, r) => { const a = Math.floor(x / 4), b = Math.floor(z / 4); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of S.get(`${a + i},${b + j}`) || []) if (Math.hypot(p.x - x, p.z - z) < r) return true; return false; }; }

function merged(parts) {
  const pos = [], nor = [], col = [];
  for (const [geo, color, m] of parts) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m); g.computeVertexNormals(); const c = new THREE.Color(color); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
const T = (x, y, z, sx = 1, sy = sx, sz = sx, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sx, sy, sz));
export const TREE_GEO = {
  conifer: merged([[new THREE.CylinderGeometry(0.07, 0.1, 0.4, 5), '#5b3d26', T(0, 0.2, 0)], [new THREE.ConeGeometry(0.52, 0.9, 7), '#ffffff', T(0, 0.75, 0)], [new THREE.ConeGeometry(0.4, 0.8, 7), '#ffffff', T(0, 1.2, 0, 1, 1, 1, 0.5)], [new THREE.ConeGeometry(0.25, 0.6, 7), '#ffffff', T(0, 1.65, 0)]]),
  leafy: merged([[new THREE.CylinderGeometry(0.07, 0.11, 0.6, 5), '#6a4a30', T(0, 0.3, 0)], [new THREE.IcosahedronGeometry(0.52, 1), '#ffffff', T(0, 1.0, 0, 1, 0.9, 1)], [new THREE.IcosahedronGeometry(0.36, 0), '#f3ffdf', T(0.3, 0.8, 0.12)], [new THREE.IcosahedronGeometry(0.33, 0), '#ffffff', T(-0.27, 0.85, -0.14)]]),
};
export function treeMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  m.onBeforeCompile = (s) => { s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5; transformed.xz+=vec2(sin(uT*1.7+ph),cos(uT*1.3+ph))*.045*position.y*position.y;'); };
  return m;
}
const HOUSE = merged([[box(0.9, 0.6, 0.7), '#fff6e4', T(0, 0.3, 0)], [new THREE.CylinderGeometry(0.01, 0.62, 0.42, 4, 1), '#b5502f', T(0, 0.81, 0, 1.12, 1, 0.9, Math.PI / 4).multiply(T(0, 0, 0))], [box(0.14, 0.3, 0.02), '#6b4226', T(0.1, 0.15, 0.355)], [box(0.14, 0.14, 0.02), '#4f7f93', T(-0.24, 0.36, 0.355)], [box(0.1, 0.28, 0.1), '#d9cdb8', T(0.25, 0.92, 0)]]);

function plant({ front, legs, height, siteList, near, quality, U, roadHash, riverHash }) {
  const group = new THREE.Group(), R = rng(27), tm = treeMaterial(U), hm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const chunks = [], M = new THREE.Object3D(), col = new THREE.Color();
  for (const leg of legs) for (let a = 0; a < leg.P.length; a += 80) {
    const items = { conifer: [], leafy: [], house: [] }, P = leg.P.slice(a, a + 80), n = P.length * (quality > 1 ? 3.6 : 2);
    let village = R() < 0.4;
    for (let i = 0; i < n; i++) {
      const p = P[Math.floor(R() * P.length)], an = R() * 6.283, r = 2 + R() ** 1.6 * 16, x = p.x + Math.cos(an) * r, z = p.z + Math.sin(an) * r, h = height(x, z);
      if (h < 0.35 || h > 11 || near(x, z, siteList, 8.2) || siteList.some((s) => { const f = front(s, x, z); return f.lz > 0 && f.lz < 23 && f.lx < 9 - f.lz * 0.1; })) continue;
      const slope = Math.abs(height(x + 0.8, z) - height(x - 0.8, z)) + Math.abs(height(x, z + 0.8) - height(x, z - 0.8)); if (slope > 2.4) continue;
      if (roadHash(x, z, 1.75) || riverHash(x, z, 1.3)) continue;
      if (village && r < 7 && slope < 0.7 && R() < 0.16 && !roadHash(x, z, 2.1)) items.house.push([x, h - 0.05, z, 0.9 + R() * 0.5, R() * 6.28]);
      else items[R() < smooth(1.5, 5, h) * 0.8 + 0.12 ? 'conifer' : 'leafy'].push([x, h - 0.06, z, 0.6 + R() * 0.75, R() * 6.28]);
    }
    const c = { x: P[P.length >> 1].x, z: P[P.length >> 1].z, meshes: [] };
    for (const [k, list] of Object.entries(items)) {
      if (!list.length) continue;
      const im = new THREE.InstancedMesh(k === 'house' ? HOUSE : TREE_GEO[k], k === 'house' ? hm : tm, list.length);
      list.forEach(([x, y, z, s, r], i) => {
        M.position.set(x, y, z); M.scale.set(s, s * (0.85 + R() * 0.35), s); M.rotation.y = r; M.updateMatrix(); im.setMatrixAt(i, M.matrix);
        if (k === 'conifer') col.setHSL(0.35 + R() * 0.05, 0.5, 0.13 + R() * 0.07); else if (k === 'leafy') col.setHSL(0.2 + R() * 0.1, 0.55, 0.2 + R() * 0.11); else col.setHSL(0.09, 0.4, 0.86 + R() * 0.12);
        if (k === 'leafy' && R() < 0.025) col.set('#eba9bf'); im.setColorAt(i, col);
      });
      im.castShadow = true; im.receiveShadow = k === 'house'; im.computeBoundingSphere(); group.add(im); c.meshes.push(im);
    }
    chunks.push(c);
  }
  return { group, update(cam) { const far = quality > 1 ? 230 : 130; for (const c of chunks) { const v = Math.hypot(c.x - cam.x, c.z - cam.z, cam.y) < far; for (const m of c.meshes) m.visible = v; } } };
}

function makeLabels(sites, height) {
  const group = new THREE.Group(), S = {};
  const make = (text, px, style) => {
    const c = document.createElement('canvas').getContext('2d'); c.font = style; const w = Math.ceil(c.measureText(text).width) + 60;
    const t = canvasTexture(w, px * 1.9, (g, W2, H2) => { g.font = style; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px * 0.24; g.strokeStyle = 'rgba(52,28,14,.85)'; g.strokeText(text, W2 / 2, H2 / 2); g.fillStyle = '#fff6df'; g.fillText(text, W2 / 2, H2 / 2); });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); s.userData.r = w / (px * 1.9); s.renderOrder = 6; group.add(s); return s;
  };
  for (const [k, s] of Object.entries(sites)) { S[k] = { s: make(LABEL[k], 64, '700 64px "Oleo Script", "Naslovi CSZ"'), y: height(s.road.x, s.road.z) }; S[k].s.position.set(s.road.x, S[k].y + 3, s.road.z); }
  const countries = COUNTRIES.map(([n, la, lo]) => { const s = make(n, 56, '800 56px "Alegreya Sans"'), p = MAP.toXZ(la, lo); s.position.set(p.x, 14, p.z); return s; });
  return { group, update(alt, active) {
    for (const [k, { s, y }] of Object.entries(S)) { const on = active === 'all' ? MAIN.includes(k) : active?.includes(k); s.visible = on && alt > 20; const q = alt * 0.055; s.scale.set(q * s.userData.r, q, 1); s.position.y = y + 1.5 + alt * 0.05; s.material.opacity = smooth(20, 34, alt); }
    for (const s of countries) { s.visible = alt > 90; const q = alt * 0.042; s.scale.set(q * s.userData.r, q, 1); s.material.opacity = smooth(90, 150, alt) * 0.75; }
  } };
}
const MAIN = ['sela', 'plitvice', 'banjaluka', 'jajce', 'sarajevo', 'mostar', 'trebinje', 'kotor', 'dubrovnik', 'split', 'zadar'];
const LABEL = { sela: 'Sela pri Dobovi', rastoke: 'Rastoke', plitvice: 'Plitvice', bihac: 'Bihać', banjaluka: 'Banjaluka', jajce: 'Jajce', travnik: 'Travnik', sarajevo: 'Sarajevo', konjic: 'Konjic', jablanica: 'Jablanica', mostar: 'Mostar', blagaj: 'Blagaj', trebinje: 'Trebinje', kotor: 'Kotor', perast: 'Perast', dubrovnik: 'Dubrovnik', ston: 'Ston', split: 'Split', zadar: 'Zadar' };
