import * as THREE from 'three';
import { mesh, ball, cyl, box, mat } from './kit.js';

// Stilizirani liki. Barve in pričeske prilagodi tukaj, ko bodo na voljo fotografije.
export const LOOKS = {
  jakob: { h: 1.0, skin: '#eebd96', hair: '#4a2f1d', style: 'short', top: '#2f6d8c', legs: '#2c3444' },
  nika: { h: 0.93, skin: '#f3c8a4', hair: '#8a5530', style: 'long', top: '#e0a030', legs: '#39536b' },
  bostjan: { h: 1.0, skin: '#e8b48c', hair: '#8e8a85', style: 'short', top: '#7d2b26', legs: '#4c4438', wide: 1.12 },
  andrejka: { h: 0.92, skin: '#f1c4a0', hair: '#b0713e', style: 'bob', top: '#2f8576', legs: '#4a3550' },
};

export function makePerson(who, { bust = false } = {}) {
  const L = LOOKS[who], g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const w = L.wide || 1, skin = mat(L.skin, { roughness: 0.7 }), top = mat(L.top), hair = mat(L.hair, { roughness: 0.95 }), legs = mat(L.legs), dark = mat('#2a1a14');
  const base = bust ? 0 : 0.62;
  if (!bust) for (const s of [-1, 1]) { mesh(cyl(0.085, 0.075, 0.6, 12), legs, s * 0.11 * w, 0.33, 0, inner); mesh(ball(0.1, 12), dark, s * 0.11 * w, 0.06, 0.05, inner).scale.set(0.9, 0.6, 1.4); }
  const torso = mesh(new THREE.CapsuleGeometry(0.2, 0.26, 6, 16), top, 0, base + 0.24, 0, inner); torso.scale.set(w, 1, 0.82);
  const head = new THREE.Group(); head.position.y = base + 0.76; inner.add(head);
  mesh(cyl(0.07, 0.07, 0.14, 10), skin, 0, -0.22, 0, head);
  mesh(ball(0.21, 24), skin, 0, 0, 0, head).scale.set(0.96, 1.05, 0.95);
  mesh(ball(0.035, 10), skin, 0, -0.02, 0.205, head);
  for (const s of [-1, 1]) {
    mesh(ball(0.024, 10), dark, s * 0.075, 0.03, 0.188, head);
    mesh(ball(0.04, 10), mat('#e88f78'), s * 0.125, -0.055, 0.158, head).scale.z = 0.4;
    mesh(ball(0.04, 10), skin, s * 0.205, 0, 0, head);
    const b = mesh(box(0.06, 0.013, 0.02), hair, s * 0.075, 0.085, 0.193, head); b.rotation.z = -s * 0.12;
  }
  const smile = mesh(new THREE.TorusGeometry(0.06, 0.013, 6, 16, Math.PI), mat('#93302a'), 0, -0.07, 0.178, head); smile.rotation.z = Math.PI;
  const cap = mesh(new THREE.SphereGeometry(0.225, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, 0.025, -0.02, head); cap.rotation.x = -0.32;
  if (L.style !== 'short') { const d = L.style === 'long' ? 0.36 : 0.19; const m = mesh(new THREE.CapsuleGeometry(0.17, d, 6, 16), hair, 0, -d * 0.45, -0.09, head); m.scale.set(1.25, 1, 0.6); }
  if (who === 'bostjan') { mesh(box(0.13, 0.03, 0.03), hair, 0, -0.045, 0.2, head); }

  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group(); a.position.set(s * 0.23 * w, base + 0.42, 0); inner.add(a);
    mesh(new THREE.CapsuleGeometry(0.06, 0.26, 4, 10), top, 0, -0.15, 0, a); mesh(ball(0.065, 12), skin, 0, -0.36, 0, a);
    a.rotation.z = s * 0.15; return a;
  });
  if (bust) arms.forEach((a) => (a.rotation.x = -1.1));
  g.scale.setScalar(L.h);

  const props = {};
  const hold = (name, build, arm = 1) => { const p = new THREE.Group(); p.position.set(0, -0.4, 0.06); build(p); arms[arm].add(p); p.visible = false; props[name] = p; };
  if (!bust) {
    hold('photo', (p) => { mesh(box(0.2, 0.13, 0.08), '#222428', 0, 0, 0, p); mesh(cyl(0.045, 0.045, 0.08, 14), '#555b63', 0, -0.07, 0, p); });
    hold('coffee', (p) => { mesh(cyl(0.06, 0.045, 0.09, 14), '#fff8ea', 0, 0, 0.03, p); mesh(cyl(0.052, 0.052, 0.01, 14), '#4a2616', 0, 0.043, 0.03, p); p.rotation.x = 1.3; });
    hold('eat', (p) => { mesh(cyl(0.17, 0.12, 0.03, 20), '#fff8ea', 0, 0, 0.12, p); for (let i = 0; i < 4; i++) { const c = mesh(new THREE.CapsuleGeometry(0.025, 0.1, 4, 8), '#6b3319', (i - 1.5) * 0.06, 0.035, 0.12, p); c.rotation.x = Math.PI / 2; } p.rotation.x = 1.25; });
    hold('shop', (p) => { mesh(box(0.24, 0.26, 0.12), '#d9a441', 0, -0.17, 0, p); mesh(ball(0.07, 10), '#b3261e', 0.04, -0.02, 0, p); });
  }
  g.userData.pose = (name) => { g.userData.mode = name; for (const [k, p] of Object.entries(props)) p.visible = k === name; };
  g.userData.laugh = (t) => { inner.position.y = Math.abs(Math.sin(t * 5)) * 0.018 * (0.5 + 0.5 * Math.sin(t * 0.8)); head.rotation.y = Math.sin(t * 0.9) * 0.45; head.rotation.z = Math.sin(t * 1.7) * 0.08; };
  g.userData.update = (t) => {
    const m = g.userData.mode, [l, r] = arms;
    inner.position.y = Math.abs(Math.sin(t * 3)) * 0.03; head.rotation.set(0, Math.sin(t * 0.8) * 0.3, Math.sin(t * 1.3) * 0.06);
    l.rotation.set(0, 0, -0.15); r.rotation.set(0, 0, 0.15);
    if (m === 'photo') { r.rotation.set(-1.75, 0, -0.35); l.rotation.set(-1.75, 0, 0.35); head.rotation.y *= 0.2; }
    else if (m === 'coffee') r.rotation.set(-1.3 - 0.55 * Math.max(0, Math.sin(t * 1.4)), 0, -0.25);
    else if (m === 'eat') { r.rotation.set(-1.25, 0, -0.3); l.rotation.set(-1.3 - 0.9 * Math.max(0, Math.sin(t * 3)), 0, 0.35); }
    else if (m === 'shop') { r.rotation.set(-0.2, 0, 0.25 + Math.sin(t * 3) * 0.08); l.rotation.set(-2.4 + Math.sin(t * 6) * 0.2, 0, -0.3); }
    else if (m === 'cheer') { l.rotation.set(0, 0, -2.6 + Math.sin(t * 7) * 0.25); r.rotation.set(0, 0, 2.6 - Math.sin(t * 7) * 0.25); inner.position.y = Math.abs(Math.sin(t * 5)) * 0.12; }
  };
  return g;
}
