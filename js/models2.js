// DIGITAL TIME TRAVEL — жаңа тарихи нысандар (процедуралық 3D): Есік қорғаны, Айша бибі, Ботай, Хан ордасы,
// Шоқан лагері, Сәтбаев кені, Ембі, Болашақ қаласы, Тайқазан, Әл-Фараби астролябиясы.
import * as THREE from 'three';
import * as MD from './models.js';

const st = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, metalness: .05, ...o });
const ph = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .8, clearcoatRoughness: .2, ...o });
function mk(geo, m, cast = true) { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; return o; }
function ctex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }

export const GOLD = () => ph(0xffc534, { metalness: 1, roughness: .14, clearcoat: 1, emissive: 0x7a4a00, emissiveIntensity: .55 });
export const BRONZE = () => ph(0xb4743a, { metalness: .95, roughness: .28, emissive: 0x2a1200, emissiveIntensity: .2 });

// ---------- терракота ою-өрнегі (Айша бибі) ----------
function terracottaTex() {
  return ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#d9a46a'; g.fillRect(0, 0, w, h);
    const S = 64;
    for (let y = 0; y < h; y += S) for (let x = 0; x < w; x += S) {
      g.save(); g.translate(x + S / 2, y + S / 2);
      g.fillStyle = (x / S + y / S) % 2 ? '#c88a52' : '#e2b27c'; g.fillRect(-S / 2 + 2, -S / 2 + 2, S - 4, S - 4);
      g.strokeStyle = '#8a5428'; g.lineWidth = 3;
      g.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 11 : 26, a = i / 16 * Math.PI * 2; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.stroke();
      g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fillStyle = '#8a5428'; g.fill();
      g.restore();
    }
  }, [2, 3]);
}

/** Айша бибі кесенесі (XI–XII ғғ.) — шаршы жоспар, бұрыштағы бағаналар, терракота ою */
export function aishaBibi() {
  const g = new THREE.Group(); const tm = st(0xffffff, { map: terracottaTex(), roughness: .8 }); const brick = st(0xc98d55, { roughness: .85 });
  const body = mk(new THREE.BoxGeometry(6, 6.4, 6), tm); body.position.y = 3.2; g.add(body);
  for (const [x, z] of [[-3, 3], [3, 3], [-3, -3], [3, -3]]) {
    const col = mk(new THREE.CylinderGeometry(.62, .72, 7.4, 16), brick); col.position.set(x, 3.7, z); g.add(col);
    for (let i = 0; i < 8; i++) { const r = mk(new THREE.TorusGeometry(.68, .05, 6, 20), st(0x8a5428)); r.rotation.x = Math.PI / 2; r.position.set(x, .6 + i * .9, z); g.add(r); }
  }
  const arch = new THREE.Shape(); arch.moveTo(-1.2, 0); arch.lineTo(-1.2, 2.6); arch.quadraticCurveTo(-1.2, 4.2, 0, 4.6); arch.quadraticCurveTo(1.2, 4.2, 1.2, 2.6); arch.lineTo(1.2, 0); arch.closePath();
  const ar = mk(new THREE.ExtrudeGeometry(arch, { depth: .3, bevelEnabled: false }), st(0x3a2414)); ar.position.set(0, 0, 3.0); g.add(ar);
  const roof = mk(new THREE.ConeGeometry(3.4, 3.6, 16), st(0xb87a46, { roughness: .7, flatShading: true })); roof.position.y = 8.2; g.add(roof);
  const drum = mk(new THREE.CylinderGeometry(3.3, 3.5, .7, 16), brick); drum.position.y = 6.6; g.add(drum);
  return g;
}

/** Есік қорғаны және «Алтын адам» (б.з.д. V–IV ғғ.) */
export function goldenMan() {
  const g = new THREE.Group(); const G = GOLD();
  const legs = mk(new THREE.CylinderGeometry(.22, .3, 1.2, 16), G); legs.position.y = .6; g.add(legs);
  const coat = mk(new THREE.CylinderGeometry(.42, .62, 1.6, 20), G); coat.position.y = 1.7; g.add(coat);
  for (let i = 0; i < 7; i++) { const b = mk(new THREE.TorusGeometry(.5 - i * .02, .03, 6, 24), ph(0xfff0a0, { metalness: 1, roughness: .1, emissive: 0x8a6000, emissiveIntensity: .6 })); b.rotation.x = Math.PI / 2; b.position.y = 1.05 + i * .22; g.add(b); }
  const belt = mk(new THREE.TorusGeometry(.5, .07, 8, 28), ph(0xffe066, { metalness: 1, roughness: .08, emissive: 0x8a6000, emissiveIntensity: .7 })); belt.rotation.x = Math.PI / 2; belt.position.y = 1.55; g.add(belt);
  const head = mk(new THREE.SphereGeometry(.3, 24, 16), st(0xd9a877)); head.position.y = 2.75; g.add(head);
  const hat = mk(new THREE.ConeGeometry(.3, 1.9, 24), G); hat.position.y = 3.85; g.add(hat);
  for (let i = 0; i < 4; i++) { const a = mk(new THREE.ConeGeometry(.04, .55, 6), ph(0xfff2b0, { metalness: 1, roughness: .1, emissive: 0xffc000, emissiveIntensity: .8 })); a.position.set(Math.cos(i * 1.57) * .16, 4.3 + i * .12, Math.sin(i * 1.57) * .16); g.add(a); }
  for (const sx of [-1, 1]) { const arm = mk(new THREE.CapsuleGeometry(.1, .7, 4, 8), G); arm.position.set(sx * .55, 1.9, 0); arm.rotation.z = sx * .25; g.add(arm); }
  const sw = mk(new THREE.BoxGeometry(.06, .9, .12), ph(0xe8f0ff, { metalness: 1, roughness: .1 })); sw.position.set(.35, 1.1, .45); sw.rotation.z = .2; g.add(sw);
  return g;
}
export function kurgan() {
  const g = new THREE.Group();
  const gt = ctex(256, 256, (c, w, h) => { c.fillStyle = '#7da04a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = `hsl(${80 + Math.random() * 25},45%,${30 + Math.random() * 18}%)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 3); } }, [6, 6]);
  // сфералық сегмент: d = 12 (модель), h = 1.2 → нақты 60 м / 6 м (1 бірлік = 5 м)
  const R = (6 * 6 + 1.2 * 1.2) / (2 * 1.2);
  const cap = mk(new THREE.SphereGeometry(R, 64, 24, 0, Math.PI * 2, 0, Math.asin(6 / R)), st(0xffffff, { map: gt, roughness: .95 })); cap.position.y = 1.2 - R; g.add(cap);
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; const s = mk(new THREE.DodecahedronGeometry(.32 + Math.random() * .15, 0), MD.MAT.rock()); s.position.set(Math.cos(a) * 6.6, .15, Math.sin(a) * 6.6); g.add(s); }
  const man = goldenMan(); man.scale.setScalar(.95); const ped = mk(new THREE.CylinderGeometry(.9, 1.1, .6, 8), MD.MAT.marble()); ped.position.y = 1.4; g.add(ped);
  man.position.y = 1.7; man.name = 'goldman'; g.add(man);
  const ring = mk(new THREE.TorusGeometry(1.15, .06, 8, 48), GOLD()); ring.rotation.x = Math.PI / 2; ring.position.y = 1.72; g.add(ring);
  return g;
}

/** Ботай қонысы (б.з.д. IV мыңжылдық) — жартылай жертөле үйлер, қоршау */
export function botai() {
  const g = new THREE.Group(); const earth = st(0x8a6a44, { roughness: 1, flatShading: true }); const wood = MD.MAT.wood();
  const pos = [[0, 0, 1.4], [-5, 2, 1.1], [5, 1.5, 1.2], [-3, -4.5, 1], [3.5, -4, 1.05], [-7, -2, .9], [7.5, -2.5, .95]];
  for (const [x, z, s] of pos) {
    const h = new THREE.Group();
    const base = mk(new THREE.CylinderGeometry(2.6, 2.8, .5, 10), earth); base.position.y = .25; h.add(base);
    const roof = mk(new THREE.ConeGeometry(2.7, 2.4, 10), st(0x9c7a4c, { roughness: 1, flatShading: true })); roof.position.y = 1.65; h.add(roof);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const p = mk(new THREE.CylinderGeometry(.05, .07, 3, 5), wood); p.position.set(Math.cos(a) * 1.3, 1.6, Math.sin(a) * 1.3); p.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); h.add(p); }
    const door = mk(new THREE.BoxGeometry(.9, 1, .2), st(0x2a1a0e)); door.position.set(0, .5, 2.6); h.add(door);
    h.position.set(x, 0, z); h.scale.setScalar(s); h.rotation.y = Math.atan2(x, z + 8); g.add(h);
  }
  // жылқы қорасы — шеңбер қоршау
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; const p = mk(new THREE.CylinderGeometry(.06, .08, 1.3, 5), wood); p.position.set(Math.cos(a) * 5 + 12, .65, Math.sin(a) * 5 + 4); g.add(p); if (i % 2 === 0) { const r = mk(new THREE.BoxGeometry(.06, .06, .95), wood); r.position.set(Math.cos(a + .087) * 5 + 12, 1, Math.sin(a + .087) * 5 + 4); r.rotation.y = -a - .087; g.add(r); } }
  // қыш ыдыстар
  for (let i = 0; i < 5; i++) { const pot = mk(new THREE.LatheGeometry([[0, 0], [.25, .05], [.34, .35], [.28, .6], [.3, .7]].map(([x, y]) => new THREE.Vector2(x, y)), 16), st(0xa0603a, { roughness: .8 })); pot.position.set(-1.5 + i * .8, 0, 4.6); g.add(pot); }
  g.userData.corral = { x: 12, z: 4, r: 5 };
  return g;
}

/** Хан ордасы — үлкен киіз үй + айналасындағы ауыл, ту */
export function orda() {
  const g = new THREE.Group();
  const big = MD.yurt(3.2); g.add(big);
  const ring = [[-9, 3], [9, 3], [-7, -7], [7, -7], [0, -10]]; for (const [x, z] of ring) { const y = MD.yurt(1.5); y.position.set(x, 0, z); y.rotation.y = Math.atan2(x, z); g.add(y); }
  const pole = mk(new THREE.CylinderGeometry(.08, .1, 9, 8), MD.MAT.wood()); pole.position.set(4.5, 4.5, 5); g.add(pole);
  const tip = mk(new THREE.ConeGeometry(.2, .6, 8), GOLD()); tip.position.set(4.5, 9.2, 5); g.add(tip);
  const flagT = ctex(256, 160, (c, w, h) => { c.fillStyle = '#00afca'; c.fillRect(0, 0, w, h); c.fillStyle = '#fec50c'; c.beginPath(); c.arc(w * .55, h * .45, 30, 0, 7); c.fill(); for (let i = 0; i < 16; i++) { c.save(); c.translate(w * .55, h * .45); c.rotate(i * Math.PI / 8); c.fillRect(36, -2, 14, 4); c.restore(); } c.fillRect(10, 8, 12, h - 16); });
  const flag = mk(new THREE.PlaneGeometry(3, 1.9, 12, 1), st(0xffffff, { map: flagT, side: THREE.DoubleSide, roughness: .7 })); flag.position.set(6.05, 8, 5); flag.name = 'flag'; g.add(flag);
  return g;
}

/** Тайқазан (1399) — қола қазан, d = 2,45 м */
export function taikazan() {
  const g = new THREE.Group(); const B = BRONZE();
  const prof = []; for (let i = 0; i <= 20; i++) { const t = i / 20; prof.push(new THREE.Vector2(.25 + Math.sin(t * Math.PI * .5) * 1.0 - (t > .9 ? (t - .9) * 1.5 : 0), t * 1.25)); }
  prof.push(new THREE.Vector2(1.18, 1.32), new THREE.Vector2(1.0, 1.32));
  const bowl = mk(new THREE.LatheGeometry(prof, 64), new THREE.MeshPhysicalMaterial({ color: 0xb4743a, metalness: .95, roughness: .28, clearcoat: .8, side: THREE.DoubleSide })); bowl.position.y = .55; g.add(bowl);
  const foot = mk(new THREE.CylinderGeometry(.45, .6, .55, 32), B); foot.position.y = .27; g.add(foot);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const h = mk(new THREE.TorusGeometry(.14, .04, 8, 16), B); h.position.set(Math.cos(a) * 1.1, 1.6, Math.sin(a) * 1.1); h.rotation.y = -a; g.add(h); }
  return g;
}

// ---------- мозаика жолағы (көгілдір-көк геометриялық өрнек) ----------
function mosaicTex(rep = [8, 1]) {
  return ctex(512, 128, (g, w, h) => {
    g.fillStyle = '#0d5f8a'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) {
      g.fillStyle = '#1fb5c9'; g.beginPath(); g.moveTo(x + 32, 8); g.lineTo(x + 60, 64); g.lineTo(x + 32, 120); g.lineTo(x + 4, 64); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x + 32, 30); g.lineTo(x + 46, 64); g.lineTo(x + 32, 98); g.lineTo(x + 18, 64); g.closePath(); g.fill();
      g.fillStyle = '#e8b84a'; g.beginPath(); g.arc(x + 32, 64, 8, 0, 7); g.fill();
    }
    g.fillStyle = '#e8b84a'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);
  }, rep);
}
function ribbedDome(r, ribs, mat, stretch = 1.25) {
  const geo = new THREE.SphereGeometry(r, 96, 32, 0, Math.PI * 2, 0, Math.PI / 2); const p = geo.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x); const k = 1 + .045 * Math.abs(Math.sin(a * ribs / 2)); v.x *= k; v.z *= k; v.y *= stretch; p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); return mk(geo, mat);
}
function pointedArch(w, h) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h * .62); s.quadraticCurveTo(-w / 2, h * .9, 0, h); s.quadraticCurveTo(w / 2, h * .9, w / 2, h * .62); s.lineTo(w / 2, 0); s.closePath(); return s; }
/** Қожа Ахмет Ясауи кесенесі — толық модель: пештақ (портал), мұнаралар, қабырға ойықтары, қабырғалы көгілдір күмбез */
export function yasawiMausoleum() {
  const g = new THREE.Group(); const brick = MD.MAT.brick(); const dark = st(0x2a1c12, { roughness: .9 });
  const tile = st(0xffffff, { map: mosaicTex([10, 1]), roughness: .35, metalness: .1 });
  const turq = ph(0x1fb5c9, { roughness: .22, metalness: .25, emissive: 0x053a44, emissiveIntensity: .35 });
  const body = mk(new THREE.BoxGeometry(12, 7.5, 15), brick); body.position.set(0, 3.75, -1.5); g.add(body);
  const band = mk(new THREE.BoxGeometry(12.1, .7, 15.1), tile); band.position.set(0, 7.1, -1.5); g.add(band);
  // қабырға ойықтары (екі қабат)
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) for (const y of [.6, 4]) { const n = mk(new THREE.ShapeGeometry(pointedArch(1.8, 2.8)), dark, false); n.position.set(sx * 6.02, y, -7 + i * 3.4); n.rotation.y = sx * Math.PI / 2; g.add(n); }
  // пештақ
  const pt = mk(new THREE.BoxGeometry(14, 14, 3), brick); pt.position.set(0, 7, 7.2); g.add(pt);
  const frame = mk(new THREE.BoxGeometry(8.6, 11.6, .2), tile); frame.position.set(0, 5.9, 8.72); g.add(frame);
  const niche = mk(new THREE.ExtrudeGeometry(pointedArch(6.4, 10.4), { depth: .3, bevelEnabled: false }), dark); niche.position.set(0, 0, 8.6); g.add(niche);
  const door = mk(new THREE.ShapeGeometry(pointedArch(2.2, 3.6)), st(0x7a4a22, { roughness: .6 }), false); door.position.set(0, 0, 8.95); g.add(door);
  const top = mk(new THREE.BoxGeometry(14.2, .6, 3.2), tile); top.position.set(0, 13.7, 7.2); g.add(top);
  for (const sx of [-1, 1]) {
    const tw = mk(new THREE.CylinderGeometry(1, 1.15, 14.6, 24), brick); tw.position.set(sx * 7.2, 7.3, 8.4); g.add(tw);
    for (const y of [3.5, 8, 12.5]) { const b = mk(new THREE.CylinderGeometry(1.03, 1.03, .55, 24), tile); b.position.set(sx * 7.2, y, 8.4); g.add(b); }
    const cap = mk(new THREE.SphereGeometry(1.05, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), turq); cap.position.set(sx * 7.2, 14.6, 8.4); g.add(cap);
    for (let i = 0; i < 2; i++) { const n = mk(new THREE.ShapeGeometry(pointedArch(1.6, 3)), dark, false); n.position.set(sx * 4.6, 1 + i * 6.2, 8.72); g.add(n); }
  }
  // барабан + үлкен күмбез
  const drum = mk(new THREE.CylinderGeometry(4.5, 4.7, 2.2, 48), tile); drum.position.set(0, 8.6, -2); g.add(drum);
  const dome = ribbedDome(4.4, 36, turq, 1.2); dome.position.set(0, 9.7, -2); g.add(dome);
  const fin = mk(new THREE.CylinderGeometry(.08, .12, 1.6, 8), GOLD()); fin.position.set(0, 15.8, -2); g.add(fin);
  const ball = mk(new THREE.SphereGeometry(.25, 16, 12), GOLD()); ball.position.set(0, 16.2, -2); g.add(ball);
  // кіші күмбездер
  for (const [x, z, r] of [[0, 4.2, 2.4], [-3.6, -7, 1.6], [3.6, -7, 1.6]]) { const d = mk(new THREE.CylinderGeometry(r, r, 1, 32), tile); d.position.set(x, 8, z); g.add(d); const dd = ribbedDome(r * .95, 24, turq, 1.1); dd.position.set(x, 8.5, z); g.add(dd); }
  return g;
}
export function yasawiSite() { const g = new THREE.Group(); const m = yasawiMausoleum(); g.add(m); const k = taikazan(); k.scale.setScalar(1.1); k.position.set(8.6, 0, 12.5); g.add(k); return g; }


/** Отырар — қала орны + Әл-Фараби астролябиясы мен монохорд */
export function otyrarSite() {
  const g = MD.ancient();
  const mono = new THREE.Group(); const box = mk(new THREE.BoxGeometry(4, .35, .6), MD.MAT.wood()); box.position.y = 1.1; mono.add(box);
  for (const x of [-1.8, 1.8]) { const b = mk(new THREE.BoxGeometry(.1, .3, .5), GOLD()); b.position.set(x, 1.4, 0); mono.add(b); }
  const str = mk(new THREE.CylinderGeometry(.012, .012, 3.6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), false); str.rotation.z = Math.PI / 2; str.position.y = 1.55; mono.add(str);
  const bridge = mk(new THREE.BoxGeometry(.08, .24, .4), GOLD()); bridge.position.set(0, 1.42, 0); bridge.name = 'bridge'; mono.add(bridge);
  for (const x of [-1.6, 1.6]) { const l = mk(new THREE.CylinderGeometry(.06, .06, 1, 8), MD.MAT.wood()); l.position.set(x, .5, 0); mono.add(l); }
  mono.position.set(-3, 0, 6); g.add(mono);
  return g;
}

/** Шоқан Уәлиханов — саяхатшы-ғалымның лагері: киіз үй, карта үстелі, глобус, теодолит */
export function explorerCamp() {
  const g = new THREE.Group(); const y = MD.yurt(2.2); y.position.set(0, 0, -3); g.add(y);
  const table = mk(new THREE.BoxGeometry(3.2, .12, 2), MD.MAT.wood()); table.position.set(0, 1.1, 3); g.add(table);
  for (const [x, z] of [[-1.4, 2.2], [1.4, 2.2], [-1.4, 3.8], [1.4, 3.8]]) { const l = mk(new THREE.CylinderGeometry(.05, .05, 1.1), MD.MAT.wood()); l.position.set(x, .55, z); g.add(l); }
  const mapT = ctex(512, 320, (c, w, h) => { c.fillStyle = '#efe0bc'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a6a3a'; c.lineWidth = 3; c.strokeRect(8, 8, w - 16, h - 16); c.strokeStyle = '#2f6fb0'; c.lineWidth = 4; c.beginPath(); c.moveTo(60, 80); c.bezierCurveTo(160, 120, 240, 60, 320, 160); c.bezierCurveTo(380, 220, 420, 240, 470, 260); c.stroke(); c.setLineDash([10, 8]); c.strokeStyle = '#c4302b'; c.beginPath(); c.moveTo(80, 250); c.lineTo(250, 190); c.lineTo(440, 110); c.stroke(); c.setLineDash([]); c.fillStyle = '#c4302b'; for (const [x, yy] of [[80, 250], [250, 190], [440, 110]]) { c.beginPath(); c.arc(x, yy, 7, 0, 7); c.fill(); } c.fillStyle = '#3a2a10'; c.font = '700 22px serif'; c.fillText('Қашқар', 400, 100); c.fillText('Жетісу', 60, 290); c.fillText('С ↑', 460, 40); c.fillText('1 : 4 000 000', 30, 40); });
  const map = mk(new THREE.PlaneGeometry(2.9, 1.8), st(0xffffff, { map: mapT, roughness: .8 })); map.rotation.x = -Math.PI / 2; map.position.set(0, 1.17, 3); g.add(map);
  const globe = new THREE.Group(); const sph = mk(new THREE.SphereGeometry(.55, 32, 16), ph(0x2f7fd0, { roughness: .3 })); globe.add(sph);
  const mer = mk(new THREE.TorusGeometry(.62, .03, 8, 48), GOLD()); globe.add(mer); globe.position.set(2.6, 1.9, 3); globe.name = 'spin'; g.add(globe);
  const tri = new THREE.Group(); for (let i = 0; i < 3; i++) { const l = mk(new THREE.CylinderGeometry(.03, .04, 1.8), MD.MAT.wood()); const a = i * 2.09; l.position.set(Math.cos(a) * .35, .85, Math.sin(a) * .35); l.rotation.set(Math.sin(a) * .2, 0, -Math.cos(a) * .2); tri.add(l); }
  const scope = mk(new THREE.CylinderGeometry(.08, .12, 1, 16), BRONZE()); scope.rotation.z = Math.PI / 2 - .5; scope.position.y = 1.85; tri.add(scope); tri.position.set(-2.8, 0, 3.4); g.add(tri);
  return g;
}

/** Баянауыл — гранит жартастар + Сәтбаев зертханасы: мыс кені кристалдары */
export function satbayevSite() {
  const g = MD.bayanaul(); g.scale.setScalar(1);
  const mal = new THREE.Group(); mal.name = 'crystals';
  for (let i = 0; i < 9; i++) { const c = mk(new THREE.OctahedronGeometry(.4 + Math.random() * .4, 0), ph(i % 3 ? 0x1fb58a : 0xd9773a, { metalness: .3, roughness: .1, emissive: i % 3 ? 0x0a5a40 : 0x6a2a00, emissiveIntensity: .7 })); c.scale.y = 2; c.position.set((Math.random() - .5) * 3, .6, (Math.random() - .5) * 2); c.rotation.z = (Math.random() - .5) * .6; mal.add(c); }
  mal.position.set(6, 0, 6); g.add(mal);
  const tower = new THREE.Group(); const legM = MD.MAT.steel();
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = mk(new THREE.CylinderGeometry(.08, .1, 6), legM); l.position.set(x * .7, 3, z * .7); l.rotation.set(-z * .1, 0, x * .1); tower.add(l); }
  const wheel = mk(new THREE.TorusGeometry(.8, .1, 8, 32), MD.MAT.red()); wheel.position.y = 6.2; wheel.name = 'spinz'; tower.add(wheel); tower.position.set(-7, 0, 5); g.add(tower);
  return g;
}

/** Ембі — теміржол бекеті, пойыз, мұнай тербелмелі сорабы, Мұғалжар қыраттары */
export function embiSite() {
  const g = new THREE.Group();
  const rail = st(0x7a7f88, { metalness: .8, roughness: .35 }); const sleeper = st(0x5a3a22);
  for (const z of [-.7, .7]) { const r = mk(new THREE.BoxGeometry(60, .12, .1), rail); r.position.set(0, .12, z + 8); g.add(r); }
  for (let i = 0; i < 60; i++) { const s = mk(new THREE.BoxGeometry(.3, .08, 2.2), sleeper); s.position.set(-30 + i, .04, 8); g.add(s); }
  const st1 = mk(new THREE.BoxGeometry(9, 3.4, 3.6), st(0xf3e3c3, { roughness: .7 })); st1.position.set(0, 1.7, 3); g.add(st1);
  const roof = mk(new THREE.BoxGeometry(9.6, .4, 4.2), st(0x2f6a5a)); roof.position.set(0, 3.6, 3); g.add(roof);
  for (let i = 0; i < 5; i++) { const w = mk(new THREE.BoxGeometry(1, 1.4, .1), st(0x9fd8ff, { emissive: 0x2a6a9a, emissiveIntensity: .6 })); w.position.set(-3.6 + i * 1.8, 1.9, 4.85); g.add(w); }
  const signT = ctex(512, 96, (c, w, h) => { c.fillStyle = '#0f3b6e'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '800 54px Montserrat, sans-serif'; c.textAlign = 'center'; c.fillText('ЕМБІ', w / 2, 66); });
  const sign = mk(new THREE.PlaneGeometry(4, .75), st(0xffffff, { map: signT })); sign.position.set(0, 4.3, 4.9); g.add(sign);
  // пойыз
  const train = new THREE.Group(); train.name = 'train';
  const loco = mk(new THREE.BoxGeometry(5, 2.2, 1.9), ph(0x1f8a5a, { metalness: .4 })); loco.position.set(0, 1.5, 0); train.add(loco);
  const cab = mk(new THREE.BoxGeometry(1.6, .9, 1.8), ph(0xf0c040, { metalness: .5 })); cab.position.set(1.4, 3, 0); train.add(cab);
  for (let i = 1; i <= 3; i++) { const v = mk(new THREE.BoxGeometry(5, 2, 1.8), ph(i % 2 ? 0x2a5fb0 : 0xc4302b, { metalness: .3 })); v.position.set(-i * 5.4, 1.4, 0); train.add(v); }
  for (let i = 0; i < 4; i++) for (const sx of [-1.6, 1.6]) for (const z of [-.95, .95]) { const wh = mk(new THREE.CylinderGeometry(.42, .42, .15, 16), st(0x222222, { metalness: .7 })); wh.rotation.x = Math.PI / 2; wh.position.set(-i * 5.4 + sx, .45, z); train.add(wh); }
  train.position.set(4, 0, 8); g.add(train);
  // мұнай сорабы (тербелмелі)
  const pj = new THREE.Group(); pj.name = 'pumpjack'; const pm = MD.MAT.steel();
  const frame = mk(new THREE.CylinderGeometry(.12, .18, 3.2, 8), pm); frame.position.y = 1.6; pj.add(frame);
  const beam = new THREE.Group(); beam.name = 'beam'; beam.position.y = 3.2; pj.add(beam);
  const bm = mk(new THREE.BoxGeometry(5, .35, .35), st(0xe0a020, { metalness: .5 })); beam.add(bm);
  const headG = mk(new THREE.CylinderGeometry(.9, .9, .4, 16, 1, false, 0, Math.PI), st(0xe0a020, { metalness: .5 })); headG.rotation.x = Math.PI / 2; headG.rotation.z = Math.PI / 2; headG.position.x = 2.5; beam.add(headG);
  const cw = mk(new THREE.BoxGeometry(.8, .8, .5), st(0x333333)); cw.position.set(-2.3, -.5, 0); beam.add(cw);
  const base = mk(new THREE.BoxGeometry(6, .3, 1.4), st(0x444a55)); base.position.y = .15; pj.add(base);
  pj.position.set(9, 0, -3); g.add(pj);
  // Мұғалжар қыраттары
  for (let i = 0; i < 6; i++) { const m = MD.mountain(3 + Math.random() * 3, 6 + Math.random() * 3, i + 7); m.position.set(-16 + i * 6.5, 0, -14 - Math.random() * 4); g.add(m); }
  return g;
}

/** Болашақ қаласы — 2050: жарқыраған мұнаралар, голограмма-сақиналар, ұшқыш платформалар */
export function futureCity() {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fe8ff, metalness: .2, roughness: .05, transmission: 0, transparent: true, opacity: .75, emissive: 0x1a6aa0, emissiveIntensity: .55, clearcoat: 1 });
  const winT = ctex(64, 256, (c, w, h) => { c.fillStyle = '#0c2440'; c.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 10) for (let x = 3; x < w; x += 9) { c.fillStyle = Math.random() > .35 ? '#7fe8ff' : '#16406a'; c.fillRect(x, y, 6, 6); } });
  const tw = st(0xffffff, { map: winT, emissiveMap: winT, emissive: 0xffffff, emissiveIntensity: .9, metalness: .5, roughness: .25 });
  const specs = [[0, 0, 1.6, 16, 'cyl'], [-5, -2, 1.2, 11, 'box'], [5, -2, 1.2, 12, 'box'], [-3, 4, 1, 8, 'cyl'], [3.5, 4, 1, 9, 'tw'], [-8, 3, 1, 7, 'box'], [8, 3, .9, 8, 'cyl']];
  for (const [x, z, r, h, k] of specs) {
    const geo = k === 'box' ? new THREE.BoxGeometry(r * 1.8, h, r * 1.8) : k === 'tw' ? new THREE.CylinderGeometry(r * .6, r * 1.1, h, 6) : new THREE.CylinderGeometry(r, r, h, 24);
    const b = mk(geo, tw); b.position.set(x, h / 2, z); g.add(b);
    const cap = mk(new THREE.SphereGeometry(r * .9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass); cap.position.set(x, h, z); g.add(cap);
    const ring = mk(new THREE.TorusGeometry(r * 1.6, .06, 8, 48), new THREE.MeshBasicMaterial({ color: 0x5fe3ff }), false); ring.rotation.x = Math.PI / 2; ring.position.set(x, h * .7, z); ring.name = 'spinring'; g.add(ring);
  }
  // голограмма: екілік код шары
  const holo = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 2), new THREE.MeshBasicMaterial({ color: 0x7fffd4, wireframe: true, transparent: true, opacity: .7 })); holo.position.set(0, 20, 0); holo.name = 'spin'; g.add(holo);
  const pad = mk(new THREE.CylinderGeometry(4, 4, .2, 48), ph(0x1a2a4a, { metalness: .6, roughness: .2 })); pad.position.set(0, .1, 9); g.add(pad);
  const padRing = mk(new THREE.TorusGeometry(3.6, .08, 8, 64), new THREE.MeshBasicMaterial({ color: 0xffd36b }), false); padRing.rotation.x = Math.PI / 2; padRing.position.set(0, .25, 9); g.add(padRing);
  return g;
}

export function buildSite(key) {
  switch (key) {
    case 'aisha': return aishaBibi();
    case 'kurgan': return kurgan();
    case 'botai': return botai();
    case 'orda': return orda();
    case 'yasawi': return yasawiSite();
    case 'otyrar': return otyrarSite();
    case 'camp': return explorerCamp();
    case 'satbayev': return satbayevSite();
    case 'embi': return embiSite();
    case 'future': return futureCity();
    default: return MD.buildLandmark(key);
  }
}
