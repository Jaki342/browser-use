import * as THREE from 'three';
import { mesh, box, cyl, ball, mat, rng } from './kit.js';
import { TREE_GEO } from './map.js';

// Miniaturne znamenitosti. Lokalno: +z gleda proti cesti, polmer ploščadi je približno 6 enot.
const STONE = '#d8cbb0', WHITE = '#f7efdf', ROOF = '#c25a35', DARK = '#7b7468', WOOD = '#8a5a35';
const foams = [], waters = { time: { value: 0 }, light: { value: new THREE.Color(1, 1, 1) } };

const rockGeo = [1, 2, 3].map((s) => { const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 3.1 * s + s) * Math.cos(v.y * 4.3 + s) * Math.sin(v.z * 3.7 - s); v.multiplyScalar(1 + n * 0.17 + 0.05 * Math.sin(v.x * 9 + s) * Math.sin(v.y * 11) * Math.cos(v.z * 8 + s)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; });
const rockMat = new THREE.MeshStandardMaterial({ color: '#a1978a', roughness: 1, flatShading: true });
const mossMat = new THREE.MeshStandardMaterial({ color: '#557a33', roughness: 1, flatShading: true });
const rock = (g, x, y, z, a, b = a, c = a, m = rockMat, k = 0) => { const r = mesh(rockGeo[(k + Math.round(Math.abs(x * 7 + z * 3))) % 3], m, x, y, z, g); r.scale.set(a, b, c); r.rotation.y = x * 2 + z; return r; };

/** Raven skalnat pomol z zelenim vrhom. */
function terrace(g, x, z, rx, rz, h, top = '#5f8a38') {
  const geo = new THREE.CylinderGeometry(1, 1.07, h, 44, 5), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), a = Math.atan2(Z, X), k = 1 + 0.05 * Math.sin(a * 5 + x) + 0.035 * Math.sin(a * 11 + p.getY(i) * 5); p.setX(i, X * k); p.setZ(i, Z * k); }
  geo.computeVertexNormals(); const m = mesh(geo, rockMat, x, h / 2, z, g); m.material = [rockMat, mat(top), rockMat]; m.scale.set(rx, 1, rz); return m;
}
function roof(g, x, y, z, w, h, d, c = ROOF) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); s.closePath();
  return mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), c, x, y, z, g);
}
function house(g, x, y, z, w = 1, h = 0.9, d = 0.9, ry = 0, o = {}) {
  const n = new THREE.Group(); n.position.set(x, y, z); n.rotation.y = ry; g.add(n);
  mesh(box(w, h, d), o.wall || WHITE, 0, h / 2, 0, n); const r = roof(n, 0, h, 0, d * 1.2, h * (o.steep || 0.5), w * 1.12, o.roof); r.rotation.y = Math.PI / 2;
  const win = mat('#ffd98a', { emissive: '#ffb84a', emissiveIntensity: 0.25 });
  for (const s of [-0.27, 0.27]) mesh(box(w * 0.16, h * 0.26, 0.02), win, s * w, h * 0.62, d / 2 + 0.005, n).castShadow = false;
  mesh(box(w * 0.18, h * 0.42, 0.02), WOOD, 0, h * 0.21, d / 2 + 0.005, n);
  return n;
}
function battlements(g, w, x, y, z, ry = 0, c = STONE) { const n = new THREE.Group(); n.position.set(x, y, z); n.rotation.y = ry; g.add(n); const k = Math.round(w / 0.28); for (let i = 0; i <= k; i++) mesh(box(0.13, 0.15, 0.2), c, -w / 2 + (i * w) / k, 0.07, 0, n); }
function wall(g, a, b, h = 1, t = 0.28, c = STONE) { const w = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(w / 0.55)); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, z = a[2] + (b[2] - a[2]) * u, m = mesh(box(+(w / n + 0.03).toFixed(3), h + 0.6, t), c, x, y + h / 2 - 0.3, z, g); m.rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0]); battlements(g, w / n, x, y + h, z, m.rotation.y, c); } }
function tower(g, x, y, z, r, h, o = {}) {
  mesh(cyl(r, r * 1.08, h, 20), o.c || STONE, x, y + h / 2, z, g); mesh(cyl(r * 1.18, r * 1.05, h * 0.1, 20), o.c || STONE, x, y + h, z, g);
  if (o.cone) mesh(new THREE.ConeGeometry(r * 1.25, r * 1.5, 20), o.roof || ROOF, x, y + h * 1.05 + r * 0.75, z, g);
  else for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; mesh(box(0.14, 0.18, 0.14), o.c || STONE, x + Math.cos(a) * r * 1.05, y + h * 1.05 + 0.08, z + Math.sin(a) * r * 1.05, g); }
}
function church(g, x, y, z, s = 1, ry = 0, o = {}) {
  const n = new THREE.Group(); n.position.set(x, y, z); n.rotation.y = ry; n.scale.setScalar(s); g.add(n); house(n, 0, 0, 0, 1.8, 1, 1, Math.PI / 2, { roof: o.roof, wall: o.wall });
  mesh(box(0.55, 2.1, 0.55), o.wall || WHITE, 0, 1.05, 0.95, n);
  if (o.dome) { mesh(cyl(0.42, 0.42, 0.4), o.wall || WHITE, 0, 1.5, -0.2, n); mesh(ball(0.46), mat(o.dome, { roughness: 0.4, metalness: 0.2 }), 0, 1.72, -0.2, n); }
  mesh(new THREE.ConeGeometry(0.42, 0.9, 4), o.roof || ROOF, 0, 2.55, 0.95, n).rotation.y = Math.PI / 4; mesh(box(0.03, 0.3, 0.03), '#d9a441', 0, 3.1, 0.95, n); mesh(box(0.16, 0.03, 0.03), '#d9a441', 0, 3.13, 0.95, n);
}
function mosque(g, x, y, z, s = 1, o = {}) {
  const n = new THREE.Group(); n.position.set(x, y, z); n.scale.setScalar(s); g.add(n); mesh(box(1.7, 1.1, 1.5), o.wall || WHITE, 0, 0.55, 0, n); mesh(cyl(0.72, 0.78, 0.22, 24), o.wall || WHITE, 0, 1.2, 0, n);
  mesh(new THREE.SphereGeometry(0.72, 24, 12, 0, 6.283, 0, 1.571), '#7f9aa0', 0, 1.3, 0, n);
  for (const i of [-0.5, 0, 0.5]) mesh(box(0.22, 0.45, 0.02), '#4f7f93', i, 0.5, 0.76, n);
  mesh(cyl(0.12, 0.15, 3.1, 14), WHITE, 1.1, 1.55, 0.4, n); mesh(cyl(0.22, 0.16, 0.14, 14), WHITE, 1.1, 2.55, 0.4, n); mesh(new THREE.ConeGeometry(0.16, 0.7, 14), '#7f9aa0', 1.1, 3.45, 0.4, n);
}
const TM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
function trees(g, list, R = rng(5)) {
  for (const type of ['conifer', 'leafy']) { const L = list.filter((t) => (t[4] || 'leafy') === type); if (!L.length) continue; const im = new THREE.InstancedMesh(TREE_GEO[type], TM, L.length), o = new THREE.Object3D(), c = new THREE.Color(); L.forEach(([x, y, z, s = 0.9], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = R() * 6; o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, type === 'conifer' ? c.setHSL(0.36, 0.5, 0.13 + R() * 0.06) : c.setHSL(0.21 + R() * 0.08, 0.55, 0.2 + R() * 0.1)); }); im.castShadow = true; g.add(im); }
}
const waterMat = new THREE.MeshStandardMaterial({ color: '#108f88', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.92 });
waterMat.onBeforeCompile = (s) => { s.uniforms.uT = waters.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; uniform float uT;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat q=sin(vQ.x*4.+uT*1.5+sin(vQ.z*3.+uT))*sin(vQ.z*5.-uT*1.2+sin(vQ.x*2.)); diffuseColor.rgb+=vec3(.3,.36,.33)*smoothstep(.86,1.,q);'); };
function lake(g, x, y, z, rx, rz = rx, color) { const m = mesh(new THREE.CylinderGeometry(1, 1, 0.08, 40), color ? Object.assign(waterMat.clone(), { onBeforeCompile: waterMat.onBeforeCompile, color: new THREE.Color(color) }) : waterMat, x, y, z, g); m.scale.set(rx, 1, rz); m.castShadow = false; return m; }
function stream(g, w, l, x, y, z, ry = 0) { const m = mesh(new THREE.BoxGeometry(w, 0.08, l), waterMat, x, y, z, g); m.rotation.y = ry; m.castShadow = false; return m; }

const fallMat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: waters.time, l: waters.light },
  vertexShader: 'varying vec2 u; varying float w; void main(){ u=uv; w=position.x*3.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float t; uniform vec3 l; varying vec2 u; varying float w; float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){ float s=n(vec2(w*5.,u.y*4.+t*4.2))*.6+n(vec2(w*13.,u.y*9.+t*7.))*.4; vec3 c=mix(vec3(.42,.80,.84),vec3(1.),smoothstep(.25,.62,s)); float e=smoothstep(0.,.1,u.x)*smoothstep(1.,.9,u.x); gl_FragColor=vec4(c*l,e*(.72+.28*s)); 
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });
const foamMat = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.72, roughness: 1, depthWrite: false });
function fall(g, w, h, x, y, z, ry = 0, out = 0.35) {
  const geo = new THREE.PlaneGeometry(w, h, 8, 12), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / h + 0.5; p.setZ(i, out * (1 - v * v) + Math.sin(p.getX(i) * 5) * 0.04); }
  const n = new THREE.Group(); n.position.set(x, y, z); n.rotation.y = ry; g.add(n); const m = new THREE.Mesh(geo, fallMat); m.position.y = -h / 2; n.add(m);
  const k = Math.ceil(w * 5); for (let i = 0; i < k; i++) { const f = new THREE.Mesh(ball(0.16, 8), foamMat); f.position.set(((i + 0.5) / k - 0.5) * w, -h, out + 0.05); f.userData.p = i * 1.7 + x; n.add(f); foams.push(f); }
}
function arch(g, span, rise, depth, thick, x, y, z, c = STONE, deck = 0.35, ends = 0.9) {
  const s = new THREE.Shape(), W = span / 2 + ends; s.moveTo(-W, 0); s.lineTo(-W, rise * 0.55); s.quadraticCurveTo(-span * 0.2, rise + thick, 0, rise + thick + deck * 0.3); s.quadraticCurveTo(span * 0.2, rise + thick, W, rise * 0.55); s.lineTo(W, 0); s.lineTo(span / 2, 0); s.absellipse(0, 0, span / 2, rise, 0, Math.PI, false); s.closePath();
  return mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 28 }).translate(0, 0, -depth / 2), c, x, y, z, g);
}
function multiArch(g, n, span, rise, depth, h, x, y, z, c = STONE) {
  const s = new THREE.Shape(), W = (n * span) / 2 + 0.4; s.moveTo(-W, 0); s.lineTo(-W, h * 0.8); s.quadraticCurveTo(0, h * 1.35, W, h * 0.8); s.lineTo(W, 0);
  for (let i = n - 1; i >= 0; i--) { const cx = (i - (n - 1) / 2) * span, r = span * 0.41, k = rise * (1 - 0.13 * Math.abs(i - (n - 1) / 2)); s.lineTo(cx + r, 0); s.absellipse(cx, 0, r, k, 0, Math.PI, false); }
  s.closePath(); return mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -depth / 2), c, x, y, z, g);
}
function palm(g, x, z, h = 1.7) { mesh(cyl(0.06, 0.1, h, 8), '#8d6b48', x, h / 2, z, g); for (let i = 0; i < 8; i++) { const l = mesh(ball(0.5, 8), '#4d8a3f', x + Math.cos(i * 0.785) * 0.4, h, z + Math.sin(i * 0.785) * 0.4, g); l.scale.set(1, 0.09, 0.22); l.rotation.set(0, -i * 0.785, -0.35); } }
const town = (g, list, o) => list.forEach(([x, y, z, s = 1, r = 0]) => house(g, x, y, z, s, s * 0.95, s * 0.9, r, o));

const spin = [], movers = [];
const B = {
  sela(g) { // domača vasica
    house(g, -1.6, 0, 0.4, 2.1, 1.3, 1.5, 0.15, { steep: 0.6 }); church(g, 2.6, 0, -1.5, 1.15, -0.2, { roof: '#8d3f2c' }); town(g, [[-3.9, 0, -1.6, 1.2, 0.5], [0.6, 0, -3.4, 1.1, -0.2], [4.6, 0, 0.8, 1.1, -0.6]]);
    for (let i = 0; i < 7; i++) mesh(box(3.2, 0.12, 0.2), i % 2 ? '#93ad4a' : '#c9b04f', -2, 0.03, -3.4 - i * 0.3, g);
    trees(g, [[-4.6, 0, 1.4, 1.2], [4.2, 0, -3, 1.3], [0.9, 0, 0.6, 0.8], [-3, 0, 2.2, 0.8], [5.2, 0, -0.8, 1], [-5, 0, -0.4, 1.1]]);
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const k = c.getContext('2d'); k.fillStyle = '#ffd400'; k.fillRect(0, 0, 512, 128); k.strokeStyle = '#111'; k.lineWidth = 8; k.strokeRect(8, 8, 496, 112); k.fillStyle = '#111'; k.font = '800 58px "Alegreya Sans"'; k.textAlign = 'center'; k.fillText('Sela pri Dobovi', 256, 84);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; mesh(new THREE.PlaneGeometry(2, 0.5), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide }), 3.3, 1.15, 3.4, g); for (const s of [2.5, 4.1]) mesh(cyl(0.03, 0.03, 1.1, 8), '#999', s, 0.5, 3.38, g);
  },
  rastoke(g) {
    terrace(g, 0, -2.9, 4.4, 1.95, 1.3); rock(g, -3.4, 0.2, -1.6, 1.8, 1.3, 1.5); rock(g, 3.4, 0.1, -1.7, 1.9, 1.2, 1.4, mossMat); lake(g, 0, 0.04, 1.5, 4.8, 2.1);
    for (const [x, w, h] of [[-2.3, 1, 1.25], [-0.9, 0.8, 1.25], [0.5, 1.1, 1.25], [2.2, 1.2, 1.25]]) fall(g, w, h, x, h + 0.05, -0.85, 0, 0.5);
    town(g, [[-2.7, 1.28, -2.4, 1.3, 0.2], [0.2, 1.28, -3.2, 1.5, -0.1], [2.8, 1.28, -2.6, 1.3, -0.3]], { wall: '#c09a6b', roof: '#7a4a30', steep: 0.75 }); house(g, -4.2, 0.1, 0.9, 1.3, 1, 1.1, 0.8, { wall: '#c09a6b', roof: '#7a4a30' });
    const w = new THREE.Group(); w.position.set(-3.35, 0.65, 1.6); w.rotation.y = 0.8; const q = new THREE.Group(); w.add(q); mesh(new THREE.TorusGeometry(0.6, 0.06, 6, 20), WOOD, 0, 0, 0, q); for (let i = 0; i < 8; i++) { const b = mesh(box(1.25, 0.06, 0.3), WOOD, 0, 0, 0, q); b.rotation.z = (i * Math.PI) / 8; } g.add(w); spin.push(q);
    trees(g, [[-4.6, 0, -1, 1.2], [4.8, 0, -0.4, 1.2], [1.6, 1.4, -4.2, 1.3], [-1.4, 1.25, -4, 1.2, 'conifer'], [4.2, 0.3, -3.6, 1.4, 'conifer']]);
  },
  plitvice(g) {
    terrace(g, 0, -4.3, 4.6, 1.6, 4.3); rock(g, -4.4, 0, -2.4, 2, 3, 2.2); rock(g, 5, 0, -3, 1.6, 2.4, 1.8, mossMat);
    terrace(g, 0, -1.9, 4.1, 1.6, 1.85); lake(g, 0, 1.86, -1.75, 3.6, 1.3, '#0c8f98'); terrace(g, -0.5, -0.2, 4.1, 1.6, 0.95); lake(g, -0.5, 0.97, -0.1, 3.6, 1.35, '#0f9690'); lake(g, 0.2, 0.06, 2.4, 4.8, 1.7, '#0a7f8c');
    for (const [x, w, h] of [[-1.7, 0.7, 2.45], [-0.3, 1.2, 2.45], [1.3, 0.7, 2.45]]) fall(g, w, h, x, 4.35, -2.72, 0, 0.35);
    for (const [x, w] of [[-2.6, 0.8], [-1.2, 1.1], [0.6, 1.2], [2.2, 0.8]]) fall(g, w, 0.92, x, 1.92, -0.42, 0, 0.3);
    for (const [x, w] of [[-3, 0.8], [-1.6, 1.1], [0, 1.2], [1.6, 1.1]]) fall(g, w, 0.9, x, 1.02, 1.32, 0, 0.3);
    for (let i = 0; i < 17; i++) { const b = mesh(box(0.34, 0.05, 0.6), WOOD, -4 + i * 0.5, 0.24, 2.9 + Math.sin(i * 0.4) * 0.45, g); b.rotation.y = -Math.cos(i * 0.4) * 0.3; }
    trees(g, [[-4.6, 2.5, -2.6, 1.2, 'conifer'], [-3.6, 2.8, -3.6, 1.4, 'conifer'], [4.4, 2.3, -2.8, 1.3, 'conifer'], [3.3, 3, -4, 1.5, 'conifer'], [-2, 4.1, -4.4, 1.2], [1.9, 4, -4.5, 1.3], [0, 4.2, -4.8, 1.2, 'conifer'], [4.5, 0.1, 0.4, 1.2], [-4.8, 0.1, 0.6, 1.1], [3.6, 0.8, -0.9, 0.7]]);
  },
  bihac(g) {
    stream(g, 13, 3, 0, 0.05, 0.6); for (const [x, w] of [[-2.6, 1.6], [-0.6, 1.8], [1.5, 1.8]]) { fall(g, w, 0.5, x, 0.55, 0, 0, 0.35); } stream(g, 7, 1.2, -0.6, 0.5, -0.6); rock(g, 3.4, 0.1, 0.2, 1, 0.6, 0.8, mossMat); rock(g, -4.4, 0.1, 0, 1, 0.6, 0.7, mossMat);
    tower(g, -3, 0, -2.9, 0.95, 2.9, { cone: 1, roof: '#7a4a30' }); church(g, 0.2, 0, -3.1, 1.1, 0.15); mosque(g, 3.2, 0, -3, 0.95); trees(g, [[-4.8, 0, -2, 1.2], [1.6, 0, -2.2, 0.9], [-1.5, 0, -2.2, 0.9], [5, 0, -1.8, 1.2], [-4.4, 0, 3, 0.9]]);
  },
  jajce(g) {
    terrace(g, 0, -2.9, 5.1, 2.1, 2.4); rock(g, -4.3, 0, -0.9, 1.1, 1.3, 0.9); rock(g, 4.3, 0, -0.9, 1.1, 1.2, 0.9); stream(g, 1.9, 2, 0, 2.4, -1.9); lake(g, 0, 0.05, 1.6, 5, 2.2);
    fall(g, 1.9, 2.4, 0, 2.46, -0.88, 0, 0.75); fall(g, 0.6, 2, -1.5, 2.1, -0.85, 0.15, 0.5); fall(g, 0.6, 1.9, 1.5, 2, -0.85, -0.15, 0.5);
    town(g, [[-3.4, 2.4, -1.8, 1, 0.3], [-2.5, 2.4, -2.9, 1, 0.1], [3.4, 2.4, -1.8, 1, -0.3], [2.4, 2.4, -2.9, 1, -0.2], [-4.2, 2.4, -2.9, 0.9, 0.6], [4.2, 2.4, -2.9, 0.9, -0.5]]);
    terrace(g, 0, -4.4, 2.7, 1.1, 3.9); wall(g, [-1.7, 3.9, -3.7], [1.7, 3.9, -3.7], 0.7); wall(g, [-1.7, 3.9, -5], [1.7, 3.9, -5], 0.7); tower(g, -1.7, 3.7, -3.7, 0.36, 1.2); tower(g, 1.7, 3.7, -3.7, 0.36, 1.2);
    trees(g, [[-1.5, 2.4, -2, 0.7], [1.5, 2.4, -2, 0.7], [-4.9, 0.2, 0.3, 1.1], [4.9, 0.2, 0.3, 1.1]]);
  },
  // Kastel: nizka kamnita trdnjava ob Vrbasu, pred njo dajak čoln
  banjaluka(g) {
    lake(g, 0, 0.05, 3.1, 5.9, 1.7, '#1d8f78'); terrace(g, 0, -1.3, 5.3, 2.7, 0.7);
    wall(g, [-4.2, 0.7, 0.6], [4.2, 0.7, 0.6], 1.15, 0.34); wall(g, [-4.2, 0.7, 0.6], [-3.6, 0.7, -3], 1.15, 0.34); wall(g, [4.2, 0.7, 0.6], [3.6, 0.7, -3], 1.15, 0.34); wall(g, [-3.6, 0.7, -3], [3.6, 0.7, -3], 1.3, 0.34);
    tower(g, -4.2, 0.6, 0.6, 0.72, 1.9); tower(g, 4.2, 0.6, 0.6, 0.72, 1.9); tower(g, -3.6, 0.6, -3, 0.62, 2.5, { cone: 1 }); tower(g, 3.6, 0.6, -3, 0.62, 2.5, { cone: 1 });
    mesh(box(1.1, 1.05, 0.44), WOOD, 0, 1.15, 0.6, g); house(g, -1.9, 0.7, -1.5, 1.5, 1, 1.1, 0.1); house(g, 1.9, 0.7, -1.6, 1.3, 0.9, 1, -0.15); church(g, 0, 0.7, -2, 0.85, 0, { dome: '#d9a441', wall: '#f0dcae' });
    trees(g, [[-0.9, 0.7, -0.6, 0.7], [3, 0.7, -0.6, 0.8], [-3.1, 0.7, -0.5, 0.75], [-5.2, 0, 1.3, 1], [5.3, 0, 1.2, 1]]);
    const b = new THREE.Group(); b.position.set(1.6, 0.08, 3.2); g.add(b); mesh(box(2.4, 0.16, 0.36), WOOD, 0, 0.08, 0, b); for (const s of [-1, 1]) mesh(box(0.4, 0.14, 0.3), WOOD, s * 1.3, 0.16, 0, b).rotation.z = s * 0.45; movers.push([b, 'boat', 1.6]);
  },
  travnik(g) {
    rock(g, 0.6, 0, -3.5, 4.4, 2.6, 2.1, mossMat); wall(g, [-1.8, 2.3, -2.9], [2.8, 2.3, -2.9], 0.9, 0.3, '#e6dcc4'); wall(g, [-1.8, 2.3, -4.4], [2.8, 2.3, -4.4], 0.9, 0.3, '#e6dcc4'); tower(g, -1.8, 2, -3.3, 0.7, 1.9, { c: '#e6dcc4' }); tower(g, 2.8, 2, -3.3, 0.5, 1.7, { c: '#e6dcc4' });
    mosque(g, -2.8, 0, -0.6, 1.15, { wall: '#e8c58c' }); town(g, [[0.4, 0, -0.8, 1.2, 0.1], [2, 0, -0.9, 1.1, -0.2], [3.7, 0, -0.6, 1.2, -0.3]]); stream(g, 12, 0.8, 0, 0.05, 1, 0.05);
    for (let i = 0; i < 6; i++) { const x = -4.2 + i * 0.55, z = 2.3 + (i % 2) * 0.6; mesh(ball(0.19, 10), '#fffaf0', x, 0.27, z, g).scale.set(1.3, 0.95, 1); mesh(ball(0.09, 8), '#3a3230', x + 0.25, 0.32, z, g); for (const s of [-0.1, 0.1]) mesh(cyl(0.025, 0.025, 0.2, 5), '#3a3230', x + s, 0.1, z, g); }
    trees(g, [[-4.8, 0, -1.6, 1.3, 'conifer'], [4.8, 0.2, -2, 1.3, 'conifer'], [-3.4, 0.4, -3.2, 1.2, 'conifer'], [4.7, 0, 1.9, 0.9]]);
  },
  sarajevo(g) {
    rock(g, -3, 0, -4.4, 3.4, 2.4, 1.6, mossMat); rock(g, 3.2, 0, -4.4, 3.4, 2, 1.6, mossMat); mesh(new THREE.CylinderGeometry(4.7, 4.7, 0.08, 40), '#cfc2ab', 0, 0.03, 0.6, g);
    const s = new THREE.Group(); s.position.set(0, 0.05, 0.7); g.add(s); mesh(cyl(1, 1.1, 0.3, 8), STONE, 0, 0.15, 0, s); mesh(cyl(0.62, 0.72, 0.9, 8), STONE, 0, 0.7, 0, s); mesh(cyl(0.95, 0.7, 0.9, 8), '#8d5f39', 0, 1.6, 0, s); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39; mesh(box(0.42, 0.5, 0.03), '#5b3a22', Math.sin(a) * 0.84, 1.66, Math.cos(a) * 0.84, s).rotation.y = a; } mesh(cyl(1.35, 1.25, 0.09, 8), '#6b4427', 0, 2.1, 0, s); mesh(new THREE.SphereGeometry(0.95, 8, 8, 0, 6.283, 0, 1.571), '#5e8f86', 0, 2.12, 0, s).scale.y = 0.8; mesh(new THREE.ConeGeometry(0.07, 0.5, 8), '#d9a441', 0, 3.1, 0, s);
    for (const x of [-4, -2.8, 2.9, 4.1]) { const h = house(g, x, 0, -0.7, 1.1, 0.9, 1.1, x < 0 ? 0.35 : -0.35, { wall: '#a8764a' }); mesh(box(1.1, 0.05, 0.5), ['#b3261e', '#e0a030'][x > 0 ? 1 : 0], 0, 0.72, 0.75, h).rotation.x = 0.3; }
    mosque(g, -1.7, 0, -2.6, 1.3); town(g, [[1.3, 0, -2.6, 1.2, 0], [2.8, 0.6, -3.2, 1.1, -0.2], [-4, 0.8, -3.1, 1.1, 0.3], [4.4, 0.9, -3.4, 1, -0.3], [-2.8, 2, -4.2, 0.9, 0.1], [2, 1.6, -4.4, 0.9, 0]]);
    for (let i = 0; i < 9; i++) { const d = new THREE.Group(); mesh(ball(0.09, 8), '#8f97a3', 0, 0.1, 0, d).scale.set(1.5, 0.9, 0.9); mesh(ball(0.055, 8), '#5c6675', 0.12, 0.2, 0, d); const a = i * 0.9; d.position.set(Math.cos(a) * (1.8 + (i % 3) * 0.4), 0.05, 1.3 + Math.sin(a) * 1.1); d.rotation.y = i * 2; g.add(d); movers.push([d, 'peck', i]); }
  },
  konjic(g) { stream(g, 14, 3.4, 0, 0.05, -0.2); const b = multiArch(g, 6, 1.35, 1.35, 0.95, 1.6, 0, 0, -0.2, '#e0d5bd'); b.rotation.y = 0; rock(g, -5, 0, -1.8, 1.4, 1, 1.2, mossMat); town(g, [[-3.4, 0, -3.2, 1.2, 0.2], [-1.6, 0, -3.5, 1.2, 0], [3.6, 0, -3.2, 1.2, -0.2]]); mosque(g, 1, 0, -3.4, 1); rock(g, 0, 0, -5.6, 5, 3, 1.6, mossMat); trees(g, [[-4.9, 0, -2.8, 1.3, 'conifer'], [4.9, 0, -2.6, 1.3, 'conifer'], [-2.4, 0, -2.3, 0.8], [2.4, 0, -2.3, 0.8], [-4.8, 0, 2.6, 0.9]]); },
  jablanica(g) {
    lake(g, 0, 0.05, -1.2, 5.4, 2.6, '#0c7d76'); rock(g, -3.4, 0, -4.6, 3, 4.4, 1.7); rock(g, 0.6, 0, -5, 3.2, 5.2, 1.7); rock(g, 3.9, 0, -4.5, 2.6, 3.8, 1.7); const b = new THREE.Group(); b.position.set(-1.4, 0.06, -1.2); g.add(b); mesh(ball(0.5, 14), WOOD, 0, 0.05, 0, b).scale.set(1.6, 0.35, 0.6); movers.push([b, 'boat', 0]);
    // ražen
    for (const s of [-0.75, 0.75]) mesh(cyl(0.04, 0.04, 1, 6), '#444', 2.6 + s, 0.5, 2.1, g); const q = new THREE.Group(); q.position.set(2.6, 0.9, 2.1); g.add(q); const r = mesh(cyl(0.025, 0.025, 1.9, 6), '#666', 0, 0, 0, q); r.rotation.z = Math.PI / 2; const l = mesh(new THREE.CapsuleGeometry(0.21, 0.6, 6, 14), '#a4582a', 0, 0, 0, q); l.rotation.z = Math.PI / 2; for (const s of [-0.35, 0.35]) mesh(new THREE.CapsuleGeometry(0.05, 0.3, 4, 8), '#8d4520', s, 0.22, 0, q); spin.push(Object.assign(q, { axis: 'x' })); const fire = mat('#ff8a2a', { emissive: '#ff5a10', emissiveIntensity: 2 }); for (let i = 0; i < 6; i++) { const f = mesh(new THREE.ConeGeometry(0.09, 0.3, 6), fire, 2.1 + i * 0.2, 0.15, 2.1, g); movers.push([f, 'fire', i]); }
    house(g, 4.6, 0, 0.6, 1.3, 1, 1.1, -0.7, { wall: '#c09a6b' }); trees(g, [[-4.7, 0, 0.9, 1.2, 'conifer'], [-4, 0, 1.7, 0.9, 'conifer'], [4.9, 0, -1.6, 1.2, 'conifer'], [-4.8, 0.4, -2.8, 1.3, 'conifer']]);
  },
  mostar(g) {
    stream(g, 3.7, 12, 0, 0.05, 0); for (const s of [-1, 1]) { rock(g, s * 3.2, 0, 0.6, 1.4, 1.2, 2.4); rock(g, s * 3.6, 0, -2.4, 1.7, 1.4, 2); }
    arch(g, 4.1, 2.2, 1, 0.32, 0, 0.35, -0.4, '#eadfc8', 0.7, 0.7); for (const s of [-1, 1]) { mesh(box(1.1, 2.6, 1.2), STONE, s * 3.1, 1.9, -0.6, g); mesh(new THREE.ConeGeometry(0.95, 0.6, 4), '#a59c8a', s * 3.1, 3.5, -0.6, g).rotation.y = Math.PI / 4; }
    town(g, [[-4.6, 1, -1.8, 1.2, 0.3], [-4.3, 0.9, 1, 1.1, 0.7], [4.6, 1, -1.8, 1.2, -0.3], [4.3, 0.9, 1, 1.1, -0.7], [3.3, 1.2, -3.1, 1.1, -0.1]]); mosque(g, -3, 1.1, -3.4, 1); rock(g, 0, 0, -6, 5, 2.8, 1.4, mossMat);
    const d = new THREE.Group(); mesh(new THREE.CapsuleGeometry(0.08, 0.26, 4, 8), '#e8b48c', 0, 0, 0, d); mesh(ball(0.09, 10), '#e8b48c', 0, 0.28, 0, d); mesh(box(0.17, 0.1, 0.17), '#b3261e', 0, -0.08, 0, d); for (const s of [-1, 1]) mesh(new THREE.CapsuleGeometry(0.03, 0.2, 3, 6), '#e8b48c', s * 0.16, 0.12, 0, d).rotation.z = s * 1.2; g.add(d); movers.push([d, 'dive', 0]);
  },
  blagaj(g) {
    rock(g, 0.5, 1.2, -4.3, 5.2, 5.2, 2.2); rock(g, -3.9, 0.4, -2.9, 2, 3.8, 1.6); mesh(ball(1, 20), '#0f1c1e', 1.4, 0.35, -2.35, g).scale.set(1.5, 1, 0.6); lake(g, 1, 0.05, 0.6, 4.6, 2.7, '#0a7c78'); fall(g, 1.3, 0.35, 1.4, 0.4, -1.75, 0, 0.35);
    const n = house(g, -2.4, 0.1, -1.2, 2.3, 1.7, 1.3, 0.35, { roof: '#8d5a3c' }); mesh(box(1.5, 0.5, 0.35), WOOD, 0.2, 1.25, 0.8, n); house(g, -4.2, 0.1, 0.1, 1.3, 1.1, 1, 0.6, { roof: '#8d5a3c' });
    trees(g, [[-4.6, 0, 1.8, 1], [4.7, 0, -1.6, 1.2], [5, 0, 0.6, 0.9], [-3.1, 0, 0.9, 0.7]]);
  },
  trebinje(g) {
    stream(g, 13, 2.7, 0, 0.05, 0.2); arch(g, 2.6, 1.5, 0.8, 0.25, -1.4, 0, 0.2, '#e6dac0', 0.4, 0.3); arch(g, 2, 1.25, 0.8, 0.25, 1.35, 0, 0.2, '#e6dac0', 0.3, 0.6); rock(g, 0, 0, -4.6, 4.6, 2.5, 1.9, mossMat); church(g, 0.3, 2.2, -4.2, 0.95, 0, { dome: '#5e8f86', wall: '#ecdcc0' });
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) mesh(ball(0.17, 8), i % 3 ? '#5d8f3a' : '#6d3f63', -4.7 + i * 0.42, 0.2, -1.8 - r * 0.42, g); town(g, [[3, 0, -2.2, 1.2, -0.2], [4.6, 0, -1.7, 1.1, -0.4], [1.4, 0, -2.4, 1.1, 0]]); trees(g, [[-1, 0, -2, 1.2], [5, 0, 2.4, 1], [-4.9, 0, 2.4, 1]]);
  },
  kotor(g) {
    rock(g, 0.4, 0.5, -4.7, 5.6, 6.8, 2.4); rock(g, -4.2, 0, -3.2, 2.2, 4.2, 1.8); rock(g, 4.4, 0, -3.2, 2, 4.6, 1.8); lake(g, 0, 0.05, 3, 5.4, 1.7, '#0d6379');
    wall(g, [-3.6, 0, 1.2], [3.6, 0, 1.2], 0.9, 0.35); wall(g, [-3.6, 0.1, 1.2], [-2.7, 2.2, -2.1], 0.7); wall(g, [3.6, 0.1, 1.2], [2.8, 2.2, -2.1], 0.7); wall(g, [-2.7, 2.2, -2.1], [-0.3, 4.7, -2.75], 0.6); wall(g, [2.8, 2.2, -2.1], [0.4, 4.7, -2.75], 0.6); tower(g, 0, 4.6, -2.8, 0.45, 1); tower(g, -3.6, 0, 1.2, 0.5, 1.3); tower(g, 3.6, 0, 1.2, 0.5, 1.3);
    town(g, [[-2.3, 0, 0.2, 1, 0.2], [2.4, 0, 0.2, 1, -0.2], [-1.6, 0.3, -1.1, 1, 0], [1.8, 0.3, -1.2, 1, 0.1]]); for (const s of [-0.45, 0.45]) { mesh(box(0.55, 2.2, 0.55), STONE, s, 1.1, 0, g); mesh(new THREE.ConeGeometry(0.4, 0.5, 4), ROOF, s, 2.45, 0, g).rotation.y = Math.PI / 4; } mesh(box(0.6, 1.3, 1.2), STONE, 0, 0.65, -0.4, g);
  },
  perast(g) {
    lake(g, 0, 0.05, 0, 6.2, 4.6, '#0d6379'); rock(g, 0, 0, -5.5, 6, 5, 1.6); rock(g, -4.2, 0, -5, 2.6, 6, 1.6); mesh(cyl(2, 2.15, 0.35, 28), STONE, 0.3, 0.12, 0, g); church(g, 0, 0.3, -0.1, 1, 0.5, { dome: '#4d9fb0', wall: '#efe3cb' }); house(g, 1.4, 0.3, -0.6, 0.9, 0.7, 0.7, 0.4); trees(g, [[-1.1, 0.3, -0.9, 0.8, 'conifer'], [1.6, 0.3, 0.5, 0.6, 'conifer']]);
    const b = new THREE.Group(); b.position.set(-3, 0.1, 1.6); g.add(b); mesh(ball(0.5, 14), '#fff', 0, 0.08, 0, b).scale.set(1.7, 0.4, 0.6); mesh(box(0.5, 0.25, 0.4), '#b3261e', -0.1, 0.32, 0, b); movers.push([b, 'boat', 1]);
  },
  dubrovnik(g) {
    lake(g, 0, 0.05, 3, 5.6, 1.9, '#0d6379'); rock(g, 0, 0, -5.6, 5.6, 4.2, 1.6, mossMat); rock(g, 0, 0, 1.2, 4.6, 0.5, 1.2);
    const p = [[-4.2, 0, 1.4], [0, 0, 1.9], [4.2, 0, 1.2], [4.4, 0.2, -2.4], [0, 0.4, -3.6], [-4.4, 0.2, -2.4]]; p.forEach((a, i) => { wall(g, a, p[(i + 1) % 6], 1.15, 0.4, '#e2d4b6'); if (i !== 4) tower(g, a[0], a[1], a[2], 0.55, 1.6, { c: '#e2d4b6' }); }); tower(g, -2.2, 0.3, -3.3, 0.85, 2.5, { c: '#e2d4b6' });
    const R = rng(3); for (let i = 0; i < 17; i++) { const x = -3.3 + (i % 6) * 1.32, z = 0.4 - Math.floor(i / 6) * 1.05; if (i !== 8) house(g, x, 0.1, z, 1, 0.75 + R() * 0.4, 0.8, (R() - 0.5) * 0.2, { wall: '#efe3cb' }); } mesh(box(0.55, 2.3, 0.55), '#efe3cb', -0.6, 1.2, -0.65, g); mesh(ball(0.32), '#8fa3a0', -0.6, 2.42, -0.65, g);
  },
  ston(g) {
    rock(g, 0, -0.3, -3.6, 5, 3.6, 2.6, mossMat); wall(g, [-4, 0, 0.4], [-3.1, 1.6, -2], 0.8); wall(g, [-3.1, 1.6, -2], [-0.4, 3.2, -3], 0.75); wall(g, [-0.4, 3.2, -3], [2.6, 2, -2], 0.75); wall(g, [2.6, 2, -2], [4, 0, 0.4], 0.8); wall(g, [-4, 0, 0.4], [4, 0, 0.4], 0.8); tower(g, -0.4, 3, -3, 0.5, 1.4); tower(g, -3.1, 1.4, -2, 0.42, 1.2); tower(g, 2.6, 1.8, -2, 0.42, 1.2); tower(g, -4, 0, 0.4, 0.5, 1.4); tower(g, 4, 0, 0.4, 0.5, 1.4);
    town(g, [[-2, 0.1, -0.6, 1, 0], [-0.5, 0.2, -0.7, 1.1, 0], [1.1, 0.2, -0.7, 1, 0]]); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { mesh(box(1.45, 0.08, 0.75), '#efe9df', -2.4 + i * 1.6, 0.03, 1.5 + j * 0.9, g); mesh(box(1.3, 0.09, 0.6), ['#7fc3c4', '#a7d5cf'][(i + j) % 2], -2.4 + i * 1.6, 0.04, 1.5 + j * 0.9, g); }
  },
  split(g) {
    mesh(box(9.4, 0.1, 6), '#e6dcc8', 0, 0.02, 0, g); mesh(box(8.4, 1.6, 0.5), STONE, 0, 0.8, -2.8, g); for (let i = 0; i < 11; i++) { mesh(cyl(0.11, 0.13, 1.5, 12), WHITE, -3.8 + i * 0.76, 0.8, -1.9, g); } mesh(box(8.2, 0.22, 0.4), WHITE, 0, 1.65, -1.9, g);
    const t = new THREE.Group(); t.position.set(-0.6, 0, -0.9); g.add(t); for (let i = 0; i < 5; i++) { const w = 1.15 - i * 0.1, y = i * 0.95; for (const a of [-1, 1]) for (const b of [-1, 1]) mesh(box(0.2, 0.85, 0.2), WHITE, a * w * 0.42, y + 0.42, b * w * 0.42, t); mesh(box(w * 0.6, 0.85, w * 0.6), '#cfc2a4', 0, y + 0.42, 0, t); mesh(box(w + 0.16, 0.12, w + 0.16), WHITE, 0, y + 0.9, 0, t); } mesh(new THREE.ConeGeometry(0.65, 1.3, 4), '#b8ab90', 0, 5.4, 0, t).rotation.y = Math.PI / 4;
    mesh(cyl(1, 1, 1.4, 8), STONE, 1.6, 0.7, -0.8, g); mesh(new THREE.ConeGeometry(1.2, 0.8, 8), ROOF, 1.6, 1.8, -0.8, g); town(g, [[3.6, 0, -0.8, 1.2, 0], [-3.3, 0, -0.7, 1.2, 0]]); for (const x of [-4.4, -2.4, 3, 4.6]) palm(g, x, 1.4, 1.6);
  },
  zadar(g) {
    lake(g, 0, 0.05, 3, 5.6, 1.9, '#0d6379'); mesh(box(9.6, 0.24, 3.6), '#e6dcc8', 0, 0.08, -0.9, g); for (let i = 0; i < 4; i++) mesh(box(5 - i * 0.05, 0.1, 0.3), WHITE, -1.8, 0.2 - i * 0.06, 0.95 + i * 0.26, g);
    mesh(cyl(1.35, 1.35, 1.9, 28), STONE, -1.6, 1, -2, g); mesh(cyl(0.95, 0.95, 1.1, 28), STONE, -1.6, 2.4, -2, g); mesh(new THREE.ConeGeometry(1.1, 0.5, 28), ROOF, -1.6, 3.2, -2, g); mesh(box(0.85, 4, 0.85), '#efe3cb', 0.9, 2, -2.4, g); mesh(new THREE.ConeGeometry(0.65, 1.3, 4), '#b9835a', 0.9, 4.65, -2.4, g).rotation.y = Math.PI / 4;
    const s = mesh(cyl(1.15, 1.15, 0.05, 40), new THREE.MeshStandardMaterial({ color: '#14305a', emissive: '#2a7bff', emissiveIntensity: 0.9, roughness: 0.2 }), 3, 0.22, 0, g); for (let i = 0; i < 24; i++) { const a = i * 2.4, r = Math.sqrt(i / 24); const m = new THREE.MeshStandardMaterial({ emissive: new THREE.Color().setHSL((i * 0.13) % 1, 0.9, 0.55), color: '#000' }); const q = mesh(box(0.2, 0.02, 0.2), m, 3 + Math.cos(a) * r, 0.255, Math.sin(a) * r, g); movers.push([q, 'disco', i]); }
    town(g, [[3.4, 0.2, -2.2, 1.2, -0.1], [-4, 0.2, -1.8, 1.1, 0.2]]); palm(g, 4.6, -0.6, 1.4);
  },
};

export function makeLandmarks(sites) {
  const out = {};
  for (const [name, build] of Object.entries(B)) { const g = new THREE.Group(), s = sites[name]; g.position.set(s.x, s.y, s.z); g.rotation.y = s.yaw; build(g); out[name] = g; }
  return { groups: out, update(t, light, visible) {
    waters.time.value = t; waters.light.value.copy(light);
    for (const [k, g] of Object.entries(out)) { const v = visible(sites[k]); g.visible = v > 0.01; if (g.visible) g.scale.setScalar(v); }
    for (const f of foams) { const k = (t * 0.9 + f.userData.p) % 1; f.scale.setScalar(0.7 + k * 0.9); f.position.y += ((k * 0.2 - 0.03) - (f.userData.o || 0)); f.userData.o = k * 0.2 - 0.03; }
    for (const s of spin) { if (s.axis) s.rotation.x = t * 1.2; else s.rotation.z = -t * 1.3; }
    for (const [m, kind, i] of movers) {
      if (kind === 'boat') { m.position.y = 0.08 + Math.sin(t * 1.6 + i) * 0.03; m.rotation.z = Math.sin(t * 1.2 + i) * 0.05; m.position.x += (Math.sin(t * 0.25 + i) * 1.2 - (m.userData.o || 0)); m.userData.o = Math.sin(t * 0.25 + i) * 1.2; }
      else if (kind === 'peck') m.rotation.z = -Math.max(0, Math.sin(t * 4 + i * 2)) * 0.5;
      else if (kind === 'fire') m.scale.y = 0.8 + Math.sin(t * 13 + i * 2) * 0.4;
      else if (kind === 'disco') m.material.emissiveIntensity = 0.4 + 1.4 * Math.max(0, Math.sin(t * 2.4 + i * 0.8));
      else if (kind === 'dive') { const k = (t % 3.4) / 3.4, j = Math.max(0, (k - 0.45) / 0.3); m.visible = j < 1; m.position.set(0.1, 3.25 + 0.5 * Math.sin(Math.min(1, j) * 2) - 3.7 * j * j, 0.25 + j * 1.3); m.rotation.x = j * 0.9; }
    }
  } };
}
