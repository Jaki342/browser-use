import * as THREE from 'three';
import { BORDERS, COUNTRY } from '../data/trip.js';
import { box, cyl, canvasTexture, ease, lerp, mat, mesh, smooth } from './kit.js';

/** Mejni prehodi: nadstrešek s tablo, zapornica, zastavi ter rdeče-beli količki vzdolž meje. Lokalna os x kaže v smer vožnje. */
export function makeBorders(map) {
  const group = new THREE.Group(), loader = new THREE.TextureLoader();
  const flagMat = Object.fromEntries(Object.keys(COUNTRY).map((k) => { const t = loader.load(`${import.meta.env.BASE_URL}flags/${k}.png`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return [k, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 })]; }));
  const board = (k) => canvasTexture(1024, 256, (g, w, h) => {
    const eu = COUNTRY[k].eu; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = eu ? '#12398f' : '#1d5a3c'; g.fillRect(10, 10, w - 20, h - 20);
    let x = w / 2, max = w - 90;
    if (eu) { g.fillStyle = '#ffd617'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '34px sans-serif'; for (let i = 0; i < 12; i++) g.fillText('★', 128 + Math.sin(i * Math.PI / 6) * 82, h / 2 - Math.cos(i * Math.PI / 6) * 82); x = 610; max = 720; }
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 128px "Alegreya Sans"'; g.fillText(COUNTRY[k].name.toUpperCase(), x, h / 2 + 6, max);
  });
  const gates = BORDERS.map((b, i) => {
    const s = map.gates[i], G = new THREE.Group(); G.position.set(s.x, s.y, s.z); G.rotation.y = s.dir; group.add(G);
    const roof = '#f3ead8', steel = mat('#8b9296', { roughness: 0.5, metalness: 0.4 });
    for (const z of [-1.75, 1.75]) mesh(cyl(0.09, 0.09, 2.5, 10), steel, 0.6, 1.25, z, G);
    mesh(box(2, 0.16, 5), roof, 0.6, 2.55, 0, G); mesh(box(2.1, 0.06, 5.1), '#a3241d', 0.6, 2.66, 0, G);
    const sign = mesh(new THREE.PlaneGeometry(4.8, 1.2), ((t) => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.45, roughness: 0.6 }))(board(b.to)), -0.44, 3.4, 0, G); sign.rotation.y = -Math.PI / 2;
    mesh(box(0.06, 1.24, 4.84), '#dcd7cc', -0.4, 3.4, 0, G);
    let arm = null;
    if (b.control) {
      mesh(box(1, 1.25, 0.8), '#fff6e4', 0.3, 0.62, -2.4, G); mesh(box(1.02, 0.5, 0.6), mat('#3e6f86', { roughness: 0.15, metalness: 0.3 }), 0.3, 0.85, -2.32, G); mesh(box(1.2, 0.08, 1), '#a3241d', 0.3, 1.29, -2.4, G);
      mesh(box(0.22, 0.75, 0.22), '#e7b044', -0.6, 0.37, 1.55, G); arm = new THREE.Group(); arm.position.set(-0.6, 0.68, 1.55); G.add(arm);
      for (let j = 0; j < 8; j++) mesh(box(0.08, 0.1, 0.36), j % 2 ? '#fff' : '#c8261c', 0, 0, -0.18 - j * 0.36, arm);
    }
    // Zastavi obeh držav na vsaki strani ceste: stara se spusti, nova dvigne
    const flags = [];
    for (const z of [-3.3, 3.3]) for (const [k, x, isNew] of [[b.from, -2.4, false], [b.to, 1.9, true]]) {
      const zz = isNew ? z * 1.12 : z; mesh(cyl(0.045, 0.06, 4.7, 8), '#f4f1ea', x, 2.35, zz, G);
      const g = new THREE.PlaneGeometry(1.7, 1.27, 12, 1); g.translate(0.85, 0, 0); const f = mesh(g, flagMat[k], x, 3.9, zz, G); f.rotation.y = -Math.PI / 2; if (z < 0) { f.rotation.y = -Math.PI / 2; f.position.z -= 1.7; f.userData.flip = true; } f.userData.isNew = isNew; f.userData.base = g.attributes.position.array.slice(); flags.push(f);
    }
    // Mejna črta v pokrajini
    const N = 34, posts = new THREE.InstancedMesh(box(0.2, 0.42, 0.2), mat('#ffffff', { roughness: 0.7 }), N * 2), O = new THREE.Object3D(), c = Math.cos(s.dir), n = Math.sin(s.dir), red = new THREE.Color('#c8261c'), white = new THREE.Color('#fff');
    for (let j = 0; j < N; j++) { const z = (j % 2 ? 1 : -1) * (4.3 + Math.floor(j / 2) * 1.25), x = 0.6, wx = s.x + c * x + n * z, wz = s.z - n * x + c * z, y = Math.max(0.05, map.height(wx, wz)) - s.y; for (const u of [0, 1]) { O.position.set(x, y + 0.2 + u * 0.42, z); O.updateMatrix(); posts.setMatrixAt(j * 2 + u, O.matrix); posts.setColorAt(j * 2 + u, u ? white : red); } }
    posts.castShadow = true; posts.computeBoundingSphere(); G.add(posts);
    return { G, arm, flags };
  });
  return {
    group,
    /** Stanje prehoda i glede na potek kadra q. Viden je le prehod na trenutni etapi. */
    update(clock, i, q) {
      gates.forEach((g, j) => {
        g.G.visible = j === i; if (j !== i) return; const k = q; if (g.arm) g.arm.rotation.x = 1.35 * ease((k - 0.4) / 0.13);
        for (const f of g.flags) { const { isNew, base, flip } = f.userData, u = smooth(0.26, 0.5, k); f.position.y = isNew ? lerp(1.1, 3.95, u) : lerp(3.95, 1.1, u); const p = f.geometry.attributes.position; for (let v = 0; v < p.count; v++) { const x = base[v * 3], a = flip ? 1.7 - x : x; p.setZ(v, Math.sin(x * 3.4 - clock * 5 + j) * 0.13 * (a / 1.7)); } p.needsUpdate = true; }
      });
    },
  };
}
