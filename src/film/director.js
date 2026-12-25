import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeCar } from '../world/car.js';
import { makePerson } from '../world/characters.js';
import { makeMap, CAR_SCALE } from '../world/map.js';
import { makeLandmarks } from '../world/landmarks.js';
import { BORDERS, DAYS } from '../data/trip.js';
import { clamp, ease, smooth, lerp, mesh, ball, rng } from '../world/kit.js';
import { makeBorders } from '../world/borders.js';
import { buildTimeline, AD_T } from './timeline.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const FOV = 38;

function makeSky() {
  const u = { sun: { value: V(0.4, 0.6, 0.5) }, k: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 sun; uniform float k; varying vec3 d; void main(){ vec3 n=normalize(d); float h=max(n.y,0.); float s=max(dot(n,normalize(sun)),0.);
      vec3 day=mix(vec3(.80,.90,.93),vec3(.20,.47,.76),pow(h,.55)); vec3 eve=mix(vec3(1.,.58,.25),vec3(.30,.26,.45),pow(h,.5)); eve=mix(eve,vec3(1.,.42,.22),pow(s,4.)*.5*(1.-h));
      vec3 c=mix(day,eve,k); c+=vec3(1.,.85,.55)*pow(s,mix(260.,90.,k))*1.1+vec3(1.,.7,.35)*pow(s,9.)*mix(.12,.42,k); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = -10; return { mesh: m, u };
}

export async function makeDirector(renderer, quality) {
  const pm = new THREE.PMREMGenerator(renderer);
  // ── Salon ──
  const studio = new THREE.Scene(); studio.background = new THREE.Color('#1d1210'); studio.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; studio.environmentIntensity = 0.75; studio.fog = new THREE.Fog('#1d1210', 9, 24);
  const sCar = makeCar(); studio.add(sCar); sCar.userData.lights(true);
  const spot = new THREE.SpotLight('#ffe2b8', 260, 30, 0.55, 0.8); spot.position.set(3, 9, 4); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004; studio.add(spot); const back = new THREE.SpotLight('#ff9a4a', 60, 30, 0.8, 1); back.position.set(-6, 5, -6); studio.add(back);
  { const f = mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: '#3a2219', roughness: 0.35, metalness: 0.3 }), 0, -0.01, 0, studio); f.rotation.x = -Math.PI / 2; const d = mesh(new THREE.CylinderGeometry(3.3, 3.45, 0.1, 80), new THREE.MeshStandardMaterial({ color: '#54301f', roughness: 0.3, metalness: 0.4 }), 0, -0.052, 0, studio); d.receiveShadow = true; const r = mesh(new THREE.TorusGeometry(3.36, 0.022, 8, 120), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffbf5e', emissiveIntensity: 2.4 }), 0, 0.0, 0, studio); r.rotation.x = Math.PI / 2; for (let i = 0; i < 26; i++) { const b = mesh(ball(0.1 + (i % 4) * 0.07, 10), new THREE.MeshBasicMaterial({ color: i % 3 ? '#ffb75a' : '#ff6b4a', transparent: true, opacity: 0.35, fog: false }), Math.sin(i * 2.4) * 11, 1 + ((i * 37) % 50) / 11, Math.cos(i * 2.4) * 11, studio); b.castShadow = false; } }

  // ── Svet ──
  const world = new THREE.Scene(), sky = makeSky(); world.add(sky.mesh); world.fog = new THREE.Fog('#cfe3ea', 60, 300);
  const envs = [0, 1].map((k) => { const s = new THREE.Scene(), q = makeSky(); q.u.k.value = k; q.u.sun.value.set(0.4, k ? 0.12 : 0.7, 0.4); s.add(q.mesh); const g = new THREE.Mesh(new THREE.CircleGeometry(800, 20), new THREE.MeshBasicMaterial({ color: k ? '#7d5a38' : '#76874e' })); g.rotation.x = -Math.PI / 2; g.position.y = -30; s.add(g); return pm.fromScene(s, 0.02, 1, 2000).texture; });
  world.environment = envs[0]; const hemi = new THREE.HemisphereLight('#dff0ff', '#8c8a5c', 0.3), sun = new THREE.DirectionalLight('#fff1d6', 3.1); sun.castShadow = true; sun.shadow.mapSize.setScalar(quality > 1 ? 2048 : 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; world.add(hemi, sun, sun.target);
  const map = await makeMap(quality); world.add(map.group); const marks = makeLandmarks(map.sites); for (const g of Object.values(marks.groups)) world.add(g);
  const borders = makeBorders(map); world.add(borders.group);
  const car = makeCar(); car.scale.setScalar(CAR_SCALE); world.add(car);
  const crew = ['bostjan', 'andrejka', 'nika', 'jakob'].map((n) => { const p = makePerson(n); p.scale.multiplyScalar(0.82); world.add(p); return p; });
  // Oblaki
  const R = rng(8), nCl = 46, puffs = [], cl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1, transparent: true, opacity: 0.93, emissive: '#ffffff', emissiveIntensity: 0.18 }), nCl * 6); for (let i = 0; i < nCl; i++) { const x = (R() - 0.5) * 500, z = (R() - 0.5) * 520, y = 27 + R() * 8, s = 2 + R() * 3; for (let j = 0; j < 6; j++) puffs.push([x + (j - 2.5) * s * 0.75, y + R() * s * 0.3, z + (R() - 0.5) * s, s * (0.55 + R() * 0.55) * (1 - Math.abs(j - 2.5) * 0.15)]); } cl.frustumCulled = false; world.add(cl); const O = new THREE.Object3D();
  // Lebdeče razglednice za zaključek
  const loader = new THREE.TextureLoader(), cards = ['plitvice', 'mostar', 'sarajevo', 'kotor', 'jajce', 'dubrovnik', 'blagaj', 'rastoke'].map((n) => { const g = new THREE.Group(); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.16), new THREE.MeshBasicMaterial({ color: '#fff8ea', side: THREE.DoubleSide, fog: false, depthTest: false, transparent: true })); const tx = loader.load(`${import.meta.env.BASE_URL}photos/${n}.jpg`); tx.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.02), new THREE.MeshBasicMaterial({ map: tx, fog: false, toneMapped: false, depthTest: false, transparent: true })); p.position.z = 0.01; f.renderOrder = 8; p.renderOrder = 9; g.add(f, p); g.visible = false; world.add(g); return g; });

  const tl = buildTimeline(map.legs, map.gates), pos = V(), look = V(), sunDir = V(), tmp = V(), white = new THREE.Color(), fogDay = new THREE.Color('#cfe3ea'), fogEve = new THREE.Color('#eb9a5c');
  const legOf = (s) => map.legs[s.leg];

  function clear(p, target) { let need = map.height(p.x, p.z) + 1.1; for (let i = 3; i < 10; i++) { const q = i / 10, h = map.height(lerp(target.x, p.x, q), lerp(target.z, p.z, q)) + 0.5; need = Math.max(need, target.y + (h - target.y) / q); } p.y = Math.max(p.y, Math.min(need, p.y + 16)); }
  const STY = { chase: [-6.6, 2.4, 2.5], side: [1.2, 7, 1.9], front: [7.4, 3, 2], heli: [-8, -6, 6] };
  function driveCam(seg, u, outP, outL) {
    const P = map.pose(legOf(seg), u), [f, s, h] = STY[seg.style], Hm = clamp(seg.len * 0.24, 5, 50), H = Hm * Math.sin(Math.PI * clamp(seg.q, 0, 1)) ** 1.6, c = Math.cos(P.broad), n = Math.sin(P.broad), F = f - H * 0.25;
    outP.set(P.x + c * F + n * s, P.y + h + H, P.z - n * F + c * s + H * 1.15); outL.set(P.x + c * (1 + H * 0.12), P.y + 0.7, P.z - n * (1 + H * 0.12)); clear(outP, outL); return P;
  }
  function stopCam(name, k, outP, outL) { const s = map.sites[name], a = s.yaw + lerp(-0.4, 0.34, k), d = lerp(20.4, 18.2, ease(k)); outP.set(s.x + Math.sin(a) * d, s.y + lerp(8.4, 6.9, k), s.z + Math.cos(a) * d); outL.set(s.x + Math.sin(s.yaw) * 0.8, s.y + 0.9, s.z + Math.cos(s.yaw) * 0.8); const t = tmp.set(s.x, s.y + 1, s.z); clear(outP, t); }
  // Meja: kamera stoji za avtom in gleda skozi prehod v novo državo
  function borderCam(b, k, aspect, outP, outL) { const g = map.gates[b], c = Math.cos(g.dir), n = Math.sin(g.dir), r = aspect < 1 ? 1.25 : 1, F = -lerp(13.5, 10, ease(k)) * r, s = lerp(4.6, 2.4, ease(k)); outP.set(g.x + c * F + n * s, g.y + lerp(4.6, 3.5, k), g.z - n * F + c * s); outL.set(g.x + c * 2, g.y + 2, g.z - n * 2); clear(outP, tmp.set(g.x, g.y + 1.5, g.z)); }
  const P2 = V(), L2 = V();

  const D = {
    tl, map, studio, world, car, marks,
    /** Postavi celoten prizor za filmski čas t (čista funkcija časa), clock poganja okolje. */
    update(t, clock, cam, aspect) {
      const seg = tl.at(t), l = t - seg.t0, q = clamp(l / seg.dur, 0, 1); let shift = 0, eve = 0, active = null; cam.fov = FOV; cam.near = 0.1; cam.far = 2400;
      const narrow = aspect < 1, i = tl.segs.indexOf(seg);
      if (seg.type === 'ad' || seg.type === 'premium') {
        sCar.userData.update(l * 0.0, clock, Math.sin(clock * 0.5) * 0.25, 0);
        const shots = seg.type === 'ad' ? [[0, 5.4, 0.75, 7.2, 1.7, 0.62], [AD_T[0], 0.5, 0.2, 6, 0.95, 0.65], [AD_T[1], 1.8, 1.4, 7.6, 1.4, 0.7], [AD_T[2], 2.35, 2.75, 5.8, 1.6, 0.75], [AD_T[3], 4.25, 3.95, 6.6, 1.9, 0.7], [AD_T[4], 5.95, 5.6, 5.4, 1.1, 0.6]] : [[0, 0.95, 0.35, 7, 1.5, 0.7]];
        let k = shots.length - 1; while (l < shots[k][0]) k--; const S = shots[k], e = (shots[k + 1]?.[0] ?? seg.dur), v = (l - S[0]) / (e - S[0]); let from = S[1], to = S[2]; if (seg.type === 'ad' && k === 0) { from = -0.95; to = 0.55; } const a = lerp(from, to, v), d = S[3] * (narrow ? 1.75 : 1.12);
        cam.position.set(Math.cos(a) * d, S[4] + (narrow ? 0.7 : 0), Math.sin(a) * d); cam.lookAt(0, S[5], 0); shift = 1; D.frame(cam, aspect, shift); return { seg, l, q, scene: studio };
      }
      let P, alt;
      if (seg.type === 'stats') { const a = lerp(-0.2, 0.2, q), r = narrow ? 1.3 : 1; pos.set(10 + Math.sin(a) * 260, 600 * r, 20 + Math.cos(a) * 270 * r); look.set(10, 0, narrow ? 30 : 38); P = map.pose(map.legs[0], 0); map.U.reveal.value = ease(l / (seg.dur - 1.5)); shift = 1; }
      else map.U.reveal.value = 1;
      if (seg.type === 'drive') {
        seg.q = q; const e0 = lerp(seg.u0, seg.u1, ease(q)); P = driveCam(seg, e0, pos, look); active = [legOf(seg).from, legOf(seg).to, ...seg.day.stops];
        const prev = tl.segs[i - 1], B = 1.25; if (prev.type === 'border' && l < B) { const k = ease(l / B); borderCam(prev.b, 1, aspect, P2, L2); pos.lerpVectors(P2, pos, k); look.lerpVectors(L2, look, k); shift = 1 - k; }
        if (prev.type === 'stop' && l < B) { const k = ease(l / B); stopCam(prev.stop, 1, P2, L2); pos.lerpVectors(P2, pos, k); look.lerpVectors(L2, look, k); shift = 1 - k; const yo = map.pose(legOf(prev), 1).yaw, dy = Math.atan2(Math.sin(yo - P.yaw), Math.cos(yo - P.yaw)); P.yaw += dy * (1 - ease(l / 0.8)); }
        if (l > seg.dur - B) { const k = ease((l - seg.dur + B) / B); const nx = tl.segs[i + 1]; nx.type === 'border' ? borderCam(nx.b, 0, aspect, P2, L2) : stopCam(nx.stop, 0, P2, L2); pos.lerp(P2, k); look.lerp(L2, k); shift = Math.max(shift, k); }
        if (seg.day.n === DAYS.length) eve = smooth(0.2, 1, lerp(seg.u0, seg.u1, q)) * 0.75;
      } else if (seg.type === 'border') { const hold = BORDERS[seg.b].control, u = hold ? (q < 0.5 ? lerp(seg.u0, seg.us, ease(q / 0.24)) : lerp(seg.us, seg.u1, ease((q - 0.53) / 0.47))) : lerp(seg.u0, seg.u1, ease(q)); P = map.pose(legOf(seg), u); borderCam(seg.b, q, aspect, pos, look); shift = 1; active = []; if (seg.day.n === DAYS.length) eve = 0.72; }
      else if (seg.type === 'stop') { P = map.pose(legOf(seg), 1); stopCam(seg.stop, q, pos, look); shift = 1; active = []; if (seg.stop === 'zadar') eve = 0.6; if (seg.stop === 'sela') eve = 0.75; }
      else if (seg.type === 'letter') { const leg = map.legs.at(-1); P = map.pose(leg, 0.13 + q * 0.2); const c = Math.cos(P.broad), n = Math.sin(P.broad), b = lerp(6.4, 9.5, ease(q)); pos.set(P.x - c * b + n * 2.4, P.y + lerp(2.5, 4.6, q), P.z + n * b + c * 2.4); look.set(P.x + c * 5, P.y + lerp(1.7, 2.7, q), P.z - n * 5); clear(pos, tmp.set(P.x, P.y + 1, P.z)); eve = 1; }
      else if (seg.type === 'ps') { P = map.pose(map.legs.at(-1), 1); const c = Math.cos(P.yaw), n = Math.sin(P.yaw), a = 0.42 + q * 0.12, r = narrow ? 8 : 5.6; pos.set(P.x + Math.cos(P.yaw - a) * r, P.y + 1.5, P.z - Math.sin(P.yaw - a) * r); look.set(P.x + c * 0.3, P.y + 0.3, P.z - n * 0.3); eve = 0.9; }

      cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); alt = Math.max(0, pos.y - map.height(pos.x, pos.z)); D.frame(cam, aspect, shift);
      // Avto
      borders.update(clock, BORDERS.findIndex((b) => b.leg === seg.leg), seg.type === 'border' ? q : seg.u1 < 1 ? 0 : 1); const moving = seg.type === 'drive' || seg.type === 'border' || seg.type === 'letter', far = Math.max(1, (alt - 8) / 17), honk = seg.type === 'ps' ? Math.max(0, Math.sin((l - 0.9) * 9)) * (l > 0.9 && l < 1.25 || l > 1.6 && l < 1.95 ? 1 : 0) : 0;
      car.visible = seg.type !== 'stats'; car.scale.set(CAR_SCALE * far, CAR_SCALE * far * (1 + honk * 0.12), CAR_SCALE * far); car.position.set(P.x, P.y, P.z); car.rotation.set(0, 0, 0); car.rotateY(P.yaw); car.rotateZ(P.pitch); car.userData.update(moving ? P.dist * 3.6 : 0, clock, moving ? P.steer : 0.12, moving ? 1 : 0.15); car.userData.lights(eve > 0.5 || honk > 0);
      // Ekipa ob znamenitosti
      const at = seg.type === 'stop' ? seg.stop : seg.type === 'ps' ? 'sela' : null, S = at && map.sites[at]; car.userData.seated(seg.type !== 'stop'); crew.forEach((p, j) => { p.visible = seg.type === 'stop'; if (!p.visible) return; const c = Math.cos(S.yaw), n = Math.sin(S.yaw), x = [-3.5, -2.6, 2.7, 3.6][j], z = [5.2, 5.4, 5.3, 5][j]; p.position.set(S.x + c * x + n * z, S.y + 0.02, S.z - n * x + c * z); p.rotation.y = S.yaw + [0.35, 0.05, -0.15, -0.5][j]; const mode = at === 'sela' ? 'cheer' : [tripPose[at], tripPose[at] === 'photo' ? 'cheer' : tripPose[at], tripPose[at], tripPose[at] === 'eat' ? 'photo' : tripPose[at]][j]; if (p.userData.mode !== mode) p.userData.pose(mode); p.userData.update(clock + j * 0.7); });
      cards.forEach((g, j) => { g.visible = seg.type === 'letter'; if (!g.visible) return; const appear = ease((l - 4 - j * 4.4) / 2.6) * (narrow ? 1 - ease((l - 36) / 3) : 1), side = j % 2 ? 1 : -1, D0 = 7.5, hw = Math.tan((cam.fov * Math.PI) / 360) * D0 * aspect, w = narrow ? 0.52 : Math.min(0.85, hw * 0.21); const row = Math.floor(j / 2); tmp.set(side * (narrow ? hw * (0.3 + 0.36 * (row % 2)) : hw * (0.84 - 0.06 * (row % 2))), narrow ? -1.0 - row * 0.42 : 1.4 - row * 1.02, -D0 - row * 0.2); tmp.x += side * (1 - appear) * 6; tmp.y += Math.sin(clock * 0.8 + j) * 0.07; g.position.copy(cam.localToWorld(tmp)); g.quaternion.copy(cam.quaternion); g.rotateZ(side * -0.09 + Math.sin(clock * 0.6 + j) * 0.03); g.rotateY(-side * 0.25); g.scale.setScalar(w); });
      // Svetloba
      if (seg.type === 'letter') sunDir.set(Math.cos(P.broad + 0.16), 0.2, -Math.sin(P.broad + 0.16)); else { const a = S ? S.yaw + 0.85 : 0.9; sunDir.set(Math.sin(a), lerp(1.05, 0.42, eve), Math.cos(a)); if (!S) sunDir.set(0.75, lerp(1.05, 0.42, eve), 0.62); } sunDir.normalize();
      const sh = clamp(12 + alt * 1.1, 16, 170), foc = seg.type === 'stats' ? look : S && seg.type !== 'ps' ? tmp.set(S.x, S.y, S.z) : tmp.set(P.x, P.y, P.z); if (sun.userData.sh !== Math.round(sh / 6)) { sun.userData.sh = Math.round(sh / 6); const c = sun.shadow.camera, z = Math.ceil(sh / 6) * 6; c.left = c.bottom = -z; c.right = c.top = z; c.near = 1; c.far = 420; c.updateProjectionMatrix(); }
      sun.target.position.copy(foc); sun.position.copy(foc).addScaledVector(sunDir, 200); sun.color.set('#fff1d6').lerp(white.set('#ffb980'), eve); sun.intensity = lerp(2.9, 3.2, eve); hemi.intensity = lerp(0.3, 0.6, eve); hemi.color.set('#dff0ff').lerp(white.set('#d79ab0'), eve); world.environment = envs[eve > 0.5 ? 1 : 0]; world.environmentIntensity = 0.55;
      sky.u.sun.value.copy(sunDir); sky.u.k.value = eve; sky.mesh.position.copy(cam.position); world.fog.color.copy(fogDay).lerp(fogEve, eve); world.fog.near = 45 + alt * 3.2; world.fog.far = 210 + alt * 7;
      map.update(clock, cam.position, alt, seg.type === 'stats' ? 'all' : active); marks.update(clock, white.set('#ffffff').lerp(fogEve, eve * 0.5), (s) => { if (seg.type === 'stats' || seg.type === 'ps') return 1; const d = Math.hypot(s.x - cam.position.x, s.y - cam.position.y, s.z - cam.position.z); return smooth(12.5, 18.5, d) * (1 - smooth(120, 150, d)); });
      const lift = seg.type === 'stats' ? 1 : 0; puffs.forEach(([x, y, z, s], j) => { let X = ((x + clock * 0.9 + 260) % 520) - 260; const near = Math.hypot(X - cam.position.x, y - cam.position.y, z - cam.position.z), block = seg.type === 'drive' ? smooth(12, 34, Math.hypot(X - lerp(P.x, cam.position.x, clamp((y - P.y) / Math.max(1, cam.position.y - P.y), 0, 1)), z - lerp(P.z, cam.position.z, clamp((y - P.y) / Math.max(1, cam.position.y - P.y), 0, 1)))) : 1; O.position.set(X, y + lift * 6, z); O.scale.set(s, s * 0.62, s * 0.85).multiplyScalar(Math.max(0.001, smooth(10, 30, near) * block * (lift ? 0.8 : 1))); O.updateMatrix(); cl.setMatrixAt(j, O.matrix); }); cl.instanceMatrix.needsUpdate = true;
      return { seg, l, q, scene: world, honk };
    },
    /** Umakne motiv izpod besedila: desno na zaslonu, navzgor na telefonu. */
    frame(cam, aspect, k) { const w = 1000 * aspect, h = 1000; if (k > 0.001) aspect < 1 ? cam.setViewOffset(w, h, 0, h * 0.17 * k, w, h) : cam.setViewOffset(w, h, -w * 0.15 * k, 0, w, h); else cam.clearViewOffset(); cam.aspect = aspect; if (aspect < 1) cam.fov = FOV * lerp(1.25, 1.55, clamp((0.8 - aspect) / 0.35, 0, 1)); cam.updateProjectionMatrix(); },
  };
  return D;
}
import { STOPS } from '../data/trip.js';
const tripPose = Object.fromEntries(Object.entries(STOPS).map(([k, v]) => [k, v.pose]));
