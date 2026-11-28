// DIGITAL TIME TRAVEL — қосымша әлемдер (дастархан, Наурыз, алтыбақан, садақ ату, асық, бәйге, Таңбалы, Каспий, Сайрам базары, Ертіс көпірі),
// әр әлемдегі әртүрлі тапсырма-станциялар (пирамида, портал, кітап, электрокар, сандық, кристалл, қазан, қақпа) және симулятор нысандары.
import * as THREE from 'three';
import * as MD from './models.js';
import * as MD2 from './models2.js';
import * as AC from './actors.js';
import * as V from './vehicles.js';

const st = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, metalness: .05, ...o });
const ph = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .8, clearcoatRoughness: .2, ...o });
const glow = (c, i = 2.2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i, toneMapped: false });
function mk(geo, m, cast = true) { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; return o; }
function ctex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

// ======================= ЖАҢА ӘЛЕМДЕР =======================
function baursak(r = .22) { const m = mk(new THREE.SphereGeometry(r, 18, 12), ph(0xd08a3a, { roughness: .55, clearcoat: .3 })); m.scale.set(1, .8, 1); return m; }
function bowl(r, col = 0xffffff) { return mk(lathe([[0, 0], [r * .5, 0], [r * .85, r * .3], [r, r * .62], [r * .97, r * .64]]), ph(col, { side: THREE.DoubleSide })); }
/** Қазақ дастарханы: бауырсақ, бәліш (торт), самауыр, кеселер */
export function dastarkhan() {
  const g = new THREE.Group();
  const clothT = ctex(512, 512, (c, w, h) => { c.fillStyle = '#b8222c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd36b'; c.lineWidth = 10; c.strokeRect(20, 20, w - 40, h - 40); c.lineWidth = 5; for (let i = 0; i < 8; i++) { const cx = 64 + i * 55; c.beginPath(); c.moveTo(cx, 60); c.bezierCurveTo(cx, 30, cx - 20, 30, cx - 16, 48); c.moveTo(cx, 60); c.bezierCurveTo(cx, 30, cx + 20, 30, cx + 16, 48); c.stroke(); c.beginPath(); c.moveTo(cx, h - 60); c.bezierCurveTo(cx, h - 30, cx - 20, h - 30, cx - 16, h - 48); c.moveTo(cx, h - 60); c.bezierCurveTo(cx, h - 30, cx + 20, h - 30, cx + 16, h - 48); c.stroke(); } });
  const table = mk(new THREE.CylinderGeometry(6, 6, .5, 64), st(0x7a4a22, { roughness: .5 })); table.position.y = .7; g.add(table);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const l = mk(new THREE.CylinderGeometry(.18, .22, .5), st(0x5a3418)); l.position.set(Math.cos(a) * 5, .25, Math.sin(a) * 5); g.add(l); }
  const cloth = mk(new THREE.CylinderGeometry(6.05, 6.05, .04, 64), st(0xffffff, { map: clothT, roughness: .8 })); cloth.position.y = .97; g.add(cloth);
  // бауырсақ табағы
  const plate = mk(new THREE.CylinderGeometry(1.6, 1.2, .2, 40), ph(0xffffff)); plate.position.set(-2.4, 1.1, 1); g.add(plate);
  for (let i = 0; i < 24; i++) { const b = baursak(); const r = (i % 12) / 12 * Math.PI * 2; const R = i < 12 ? 1.1 : .55; b.position.set(-2.4 + Math.cos(r) * R, 1.32 + (i < 12 ? 0 : .22), 1 + Math.sin(r) * R); g.add(b); }
  // бәліш / торт — 8 бөлікке бөлінген
  const cake = new THREE.Group(); cake.name = 'cake';
  for (let i = 0; i < 8; i++) { const s = mk(new THREE.CylinderGeometry(1.2, 1.2, .7, 12, 1, false, i * Math.PI / 4 + .02, Math.PI / 4 - .04), ph(i < 3 ? 0xf4c06a : 0xe8a24a, { roughness: .5 })); s.position.y = .35; cake.add(s); if (i < 3) s.position.set(Math.cos(i * Math.PI / 4 + Math.PI / 8) * .25, .35, -Math.sin(i * Math.PI / 4 + Math.PI / 8) * .25); }
  const top = mk(new THREE.TorusGeometry(1.1, .06, 8, 48), ph(0xffffff)); top.rotation.x = Math.PI / 2; top.position.y = .72; cake.add(top);
  cake.position.set(2.4, 1, -1); g.add(cake);
  // самауыр
  const sam = new THREE.Group(); const SM = ph(0xe8c070, { metalness: 1, roughness: .18 });
  const body = mk(lathe([[0, 0], [.55, 0], [.6, .3], [.75, 1.2], [.6, 1.7], [.3, 1.9], [.2, 2.2]]), SM); sam.add(body);
  const tap = mk(new THREE.CylinderGeometry(.05, .05, .5), SM); tap.rotation.z = Math.PI / 2; tap.position.set(.85, .7, 0); sam.add(tap);
  sam.position.set(0, 1, -3.4); g.add(sam);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; const k = bowl(.32, 0xffffff); k.position.set(Math.cos(a) * 4.6, 1, Math.sin(a) * 4.6); g.add(k); }
  // көрпешелер
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const kp = mk(new THREE.BoxGeometry(3, .25, 1.4), st([0x2a5fb0, 0xc4302b, 0x0f8b5d][i % 3], { roughness: .9 })); kp.position.set(Math.cos(a) * 8, .13, Math.sin(a) * 8); kp.rotation.y = -a + Math.PI / 2; g.add(kp); }
  return g;
}
/** Наурыз: үлкен қазан (көже), ою-өрнекті киіз үйлер, көктемгі ағаш */
export function nauryz() {
  const g = new THREE.Group();
  const kz = MD2.taikazan(); kz.scale.setScalar(2); g.add(kz);
  const steam = new THREE.Group(); steam.name = 'steam'; for (let i = 0; i < 8; i++) { const s = mk(new THREE.SphereGeometry(.5 + Math.random() * .4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .35, depthWrite: false }), false); s.position.set((Math.random() - .5) * 1.5, 3.4 + i * .5, (Math.random() - .5) * 1.5); steam.add(s); } g.add(steam);
  const fire = mk(new THREE.ConeGeometry(.9, 1.4, 12, 1, true), MD.MAT.holoGold(), false); fire.position.y = .4; fire.name = 'flame'; g.add(fire);
  for (const [x, z, s] of [[-9, -3, 1.8], [9, -3, 1.8], [-6, -10, 1.5], [6, -10, 1.5]]) { const y = MD.yurt(s); y.position.set(x, 0, z); y.rotation.y = Math.atan2(-x, -z) + Math.PI; g.add(y); }
  // 7 құрамдас — 7 ыдыс
  const cols = [0xf4e6c8, 0x8a5a2b, 0xd9b26a, 0xc8323a, 0xeaeaea, 0x6aa84f, 0xf0d070];
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .32; const b = bowl(.55, 0x2a5fb0); b.position.set(Math.cos(a) * 5, 0, Math.sin(a) * 5 + 9); g.add(b); const f = mk(new THREE.SphereGeometry(.42, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), st(cols[i], { roughness: .8 })); f.scale.y = .35; f.position.set(Math.cos(a) * 5, .3, Math.sin(a) * 5 + 9); g.add(f); }
  // гүлдеген ағаш
  const tr = mk(new THREE.CylinderGeometry(.3, .45, 4, 10), MD.MAT.trunk()); tr.position.set(-12, 2, 6); g.add(tr);
  for (let i = 0; i < 14; i++) { const b = mk(new THREE.IcosahedronGeometry(.9, 1), ph(i % 2 ? 0xffc2de : 0xffffff, { roughness: .6 })); b.position.set(-12 + (Math.random() - .5) * 3.5, 4.4 + Math.random() * 1.8, 6 + (Math.random() - .5) * 3.5); g.add(b); }
  return g;
}
/** Алтыбақан — алты бақан, арқан, отырғыш (тербелмелі) */
export function altybakan() {
  const g = new THREE.Group(); const W = st(0x8a5a2b, { roughness: .7 });
  const H = 7, sp = 3.2, half = 4.5;
  for (const x of [-half, half]) for (const s of [-1, 1]) { const p = mk(new THREE.CylinderGeometry(.16, .2, H * 1.05, 10), W); p.position.set(x, H / 2, s * sp / 2); p.rotation.x = -s * Math.atan(sp / 2 / H); g.add(p); }
  for (const x of [-half, half]) { const p = mk(new THREE.CylinderGeometry(.16, .2, H, 10), W); p.position.set(x * .0 + x, H / 2, 0); p.visible = false; g.add(p); }
  const bar = mk(new THREE.CylinderGeometry(.2, .2, half * 2 + .6, 12), W); bar.rotation.z = Math.PI / 2; bar.position.y = H; g.add(bar);
  // қызыл-сары ленталар
  for (let i = 0; i < 6; i++) { const r = mk(new THREE.BoxGeometry(.06, 1.2, .3), st(i % 2 ? 0xffd36b : 0xc4302b)); r.position.set(-half + .5 + i * 1.6, H - .6, .2); g.add(r); }
  const swing = new THREE.Group(); swing.name = 'swing'; swing.position.y = H; g.add(swing);
  const rope = new THREE.MeshStandardMaterial({ color: 0xe8d8b0, roughness: .9 });
  for (const x of [-1.6, 1.6]) { const r = mk(new THREE.CylinderGeometry(.04, .04, H - 1.2, 6), rope); r.position.set(x, -(H - 1.2) / 2, 0); swing.add(r); }
  const seat = mk(new THREE.BoxGeometry(3.6, .2, .8), st(0x5a3418)); seat.position.y = -(H - 1.2); swing.add(seat);
  g.userData.swingL = H - 1.2;
  return g;
}
/** Садақ ату алаңы: нысаналар, садақ тұғыры */
export function target(r = 1.2) {
  const g = new THREE.Group(); const cols = [0xffffff, 0x1a1a1a, 0x2a7fe0, 0xe5484d, 0xffd23a];
  cols.forEach((c, i) => { const d = mk(new THREE.CylinderGeometry(r * (1 - i * .18), r * (1 - i * .18), .12 + i * .01, 48), st(c, { roughness: .6 })); d.rotation.x = Math.PI / 2; d.position.z = i * .01; g.add(d); });
  const leg = mk(new THREE.CylinderGeometry(.08, .1, r * 2.2), MD.MAT.wood()); leg.position.set(0, -r * 1.1, -.2); g.add(leg); return g;
}
export function bow() {
  const g = new THREE.Group(); const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20 - .5; pts.push(new THREE.Vector3(0, t * 2.4, -Math.cos(t * Math.PI) * .45 + Math.abs(t) * .1)); }
  g.add(mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .05, 8), ph(0x6a3a1a, { roughness: .4 })));
  const str = mk(new THREE.CylinderGeometry(.008, .008, 2.4, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), false); str.position.z = -.4; g.add(str);
  for (const y of [-1.2, 1.2]) { const t = mk(new THREE.SphereGeometry(.07, 8, 6), MD2.GOLD()); t.position.set(0, y, -.35); g.add(t); }
  return g;
}
export function arrow() { const g = new THREE.Group(); const s = mk(new THREE.CylinderGeometry(.025, .025, 1.6, 6), MD.MAT.wood()); s.rotation.x = Math.PI / 2; g.add(s); const h = mk(new THREE.ConeGeometry(.06, .22, 8), ph(0xd8dee8, { metalness: 1 })); h.rotation.x = Math.PI / 2; h.position.z = .88; g.add(h); for (let i = 0; i < 3; i++) { const f = mk(new THREE.BoxGeometry(.01, .12, .25), st(0xc4302b)); f.position.z = -.7; f.rotation.z = i * 2.09; g.add(f); } return g; }
export function archeryRange() {
  const g = MD.buildLandmark('okzhetpes');
  return g;
}
/** Асық: 3D асық сүйегі (4 жағы: алшы, тәйкі, бүк, шік) */
export function asykBone(col = 0xf2e3c4) {
  const geo = new THREE.SphereGeometry(.5, 24, 16); const p = geo.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.x *= 1.35; v.y *= .75; v.z *= .9; const pinch = Math.exp(-(v.x * v.x) * 6) * .18; v.y *= 1 - pinch; if (v.y > 0) v.y += Math.cos(v.x * 3) * .08; p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); return mk(geo, ph(col, { roughness: .4 }));
}
export function asykField() {
  const g = new THREE.Group(); const ring = mk(new THREE.TorusGeometry(5, .12, 8, 64), MD2.GOLD()); ring.rotation.x = Math.PI / 2; ring.position.y = .1; g.add(ring);
  const sand = mk(new THREE.CircleGeometry(5, 64), st(0xd8c08a, { roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.position.y = .03; g.add(sand);
  for (let i = 0; i < 9; i++) { const a = asykBone(i % 3 === 0 ? 0xe0a848 : 0xf2e3c4); a.position.set(-2.4 + i * .6, .32, 0); a.rotation.y = Math.PI / 2; g.add(a); }
  const big = asykBone(0xc4302b); big.scale.setScalar(4); big.position.set(0, 2.2, -7); big.name = 'spin'; g.add(big);
  const ped = mk(new THREE.CylinderGeometry(1.5, 1.8, .8, 8), MD.MAT.marble()); ped.position.set(0, .4, -7); g.add(ped);
  for (const [x, z] of [[-9, -5], [9, -5]]) { const y = MD.yurt(1.6); y.position.set(x, 0, z); g.add(y); }
  return g;
}
/** Бәйге ипподромы: сопақ жол, мәре, трибуна */
export function hippodrome() {
  const g = new THREE.Group(); const R1 = 13, R2 = 17;
  const shape = new THREE.Shape(); shape.absellipse(0, 0, R2 * 1.4, R2, 0, Math.PI * 2); const hole = new THREE.Path(); hole.absellipse(0, 0, R1 * 1.4, R1, 0, Math.PI * 2, true); shape.holes.push(hole);
  const track = mk(new THREE.ShapeGeometry(shape, 64), st(0xb8865a, { roughness: 1 })); track.rotation.x = -Math.PI / 2; track.position.y = .04; g.add(track);
  for (const R of [R1, R2]) { const pts = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * R * 1.4, .5, Math.sin(a) * R)); } g.add(mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 192, .07, 6, true), st(0xffffff))); }
  const fin = new THREE.Group(); for (const z of [R1, R2]) { const p = mk(new THREE.CylinderGeometry(.12, .12, 4), st(0xffffff)); p.position.set(0, 2, z); fin.add(p); }
  const ban = mk(new THREE.BoxGeometry(.1, .8, R2 - R1), st(0xc4302b)); ban.position.set(0, 3.8, (R1 + R2) / 2); fin.add(ban); g.add(fin);
  const trib = mk(new THREE.BoxGeometry(14, 3, 4), st(0x2a5fb0)); trib.position.set(0, 1.5, -R2 - 4); g.add(trib);
  const roof = mk(new THREE.BoxGeometry(15, .3, 5), st(0xffd36b)); roof.position.set(0, 5, -R2 - 4); g.add(roof);
  g.userData.track = { rx: (R1 + R2) / 2 * 1.4, rz: (R1 + R2) / 2 };
  return g;
}
/** Таңбалы: петроглифтері бар жартастар */
export function tamgaly() {
  const g = new THREE.Group();
  const glyph = ctex(512, 512, (c, w, h) => { c.fillStyle = '#5a4030'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(${60 + Math.random() * 60},${40 + Math.random() * 40},${30 + Math.random() * 30},.5)`; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); } c.strokeStyle = '#e8c79a'; c.lineWidth = 7; c.lineCap = 'round';
    const sunMan = (x, y, s) => { c.beginPath(); c.arc(x, y, 22 * s, 0, 7); c.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; c.beginPath(); c.moveTo(x + Math.cos(a) * 26 * s, y + Math.sin(a) * 26 * s); c.lineTo(x + Math.cos(a) * 40 * s, y + Math.sin(a) * 40 * s); c.stroke(); } c.beginPath(); c.moveTo(x, y + 22 * s); c.lineTo(x, y + 90 * s); c.moveTo(x - 30 * s, y + 50 * s); c.lineTo(x + 30 * s, y + 50 * s); c.moveTo(x, y + 90 * s); c.lineTo(x - 20 * s, y + 130 * s); c.moveTo(x, y + 90 * s); c.lineTo(x + 20 * s, y + 130 * s); c.stroke(); };
    sunMan(150, 110, 1); sunMan(360, 150, .8);
    const horse = (x, y) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 70, y); c.moveTo(x + 70, y); c.lineTo(x + 90, y - 30); c.moveTo(x, y); c.lineTo(x - 10, y + 35); c.moveTo(x + 15, y); c.lineTo(x + 10, y + 35); c.moveTo(x + 55, y); c.lineTo(x + 60, y + 35); c.moveTo(x + 70, y); c.lineTo(x + 78, y + 35); c.stroke(); };
    horse(90, 370); horse(290, 400); });
  for (let i = 0; i < 7; i++) { const s = 2 + Math.random() * 2.5; const r = mk(new THREE.DodecahedronGeometry(s, 0), st(0xffffff, { map: glyph, roughness: .95, flatShading: true })); r.position.set(-12 + i * 4, s * .7, (Math.random() - .5) * 5); r.rotation.set(Math.random(), Math.random() * 3, 0); g.add(r); }
  const wall = mk(new THREE.BoxGeometry(12, 7, 1.2), st(0xffffff, { map: glyph, roughness: .95 })); wall.position.set(0, 3.5, -5); wall.rotation.x = -.12; g.add(wall);
  return g;
}
/** Каспий: теңіз, шамшырақ, кеме */
export function caspian() {
  const g = new THREE.Group();
  const sea = mk(new THREE.CircleGeometry(16, 64), MD.MAT.water(), false); sea.rotation.x = -Math.PI / 2; sea.position.set(0, .05, -6); sea.scale.x = 1.4; g.add(sea);
  const lh = new THREE.Group(); const tw = mk(new THREE.CylinderGeometry(.9, 1.4, 12, 24), st(0xffffff)); tw.position.y = 6; lh.add(tw);
  for (let i = 0; i < 3; i++) { const b = mk(new THREE.CylinderGeometry(1.2 - i * .15, 1.3 - i * .15, 1.2, 24), st(0xc4302b)); b.position.y = 2 + i * 3.6; lh.add(b); }
  const lamp = mk(new THREE.SphereGeometry(.8, 24, 16), glow(0xffe08a, 3)); lamp.position.y = 12.8; lh.add(lamp); const cap = mk(new THREE.ConeGeometry(1.2, 1.4, 24), st(0xc4302b)); cap.position.y = 14; lh.add(cap);
  const beam = mk(new THREE.ConeGeometry(2.5, 18, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), false); beam.rotation.z = Math.PI / 2; beam.position.set(9, 12.8, 0); const bp = new THREE.Group(); bp.add(beam); bp.position.y = 0; bp.name = 'spin'; lh.add(bp);
  lh.position.set(12, 0, 4); g.add(lh);
  const boat = MD.boat(); boat.scale.setScalar(2.6); boat.position.set(-6, 0, -8); boat.name = 'boatF'; g.add(boat);
  for (let i = 0; i < 12; i++) { const r = mk(new THREE.DodecahedronGeometry(1 + Math.random(), 0), st(0xd8c08a, { flatShading: true })); r.position.set(-16 + i * 3, .4, 8 + Math.random() * 2); g.add(r); }
  return g;
}
/** Сайрам базары (Ұлы Жібек жолы): дүкендер, таразы, түйелер */
export function camel() {
  const g = new THREE.Group(); const C = st(0xc89a5a, { roughness: .8 });
  const body = mk(new THREE.SphereGeometry(1, 20, 14), C); body.scale.set(1.5, .8, .8); body.position.y = 2.2; g.add(body);
  for (const x of [-.5, .5]) { const h = mk(new THREE.SphereGeometry(.55, 16, 12), C); h.position.set(x, 2.95, 0); g.add(h); }
  const neck = mk(new THREE.CylinderGeometry(.22, .3, 1.6, 10), C); neck.position.set(1.6, 2.9, 0); neck.rotation.z = -.6; g.add(neck);
  const head = mk(new THREE.SphereGeometry(.35, 12, 10), C); head.scale.set(1.5, .8, .8); head.position.set(2.2, 3.6, 0); g.add(head);
  for (const [x, z] of [[-1, -.4], [-1, .4], [1, -.4], [1, .4]]) { const l = mk(new THREE.CylinderGeometry(.13, .1, 1.8, 8), C); l.position.set(x, .9, z); g.add(l); }
  const rug = mk(new THREE.BoxGeometry(1.4, .1, 1.7), st(0xc4302b)); rug.position.set(0, 3.0, 0); g.add(rug);
  return g;
}
export function balance(scale = 1) {
  const g = new THREE.Group(); const G = MD2.GOLD();
  const post = mk(new THREE.CylinderGeometry(.08, .14, 2.4, 12), G); post.position.y = 1.2; g.add(post);
  const base = mk(new THREE.CylinderGeometry(.7, .8, .2, 24), G); base.position.y = .1; g.add(base);
  const beam = new THREE.Group(); beam.name = 'beam'; beam.position.y = 2.4; g.add(beam);
  const bar = mk(new THREE.BoxGeometry(3.2, .08, .1), G); beam.add(bar);
  const pans = []; for (const s of [-1, 1]) { const pan = new THREE.Group(); pan.position.set(s * 1.5, 0, 0); beam.add(pan); for (let k = 0; k < 3; k++) { const a = k * 2.09; const ch = mk(new THREE.CylinderGeometry(.01, .01, 1.2, 4), G); ch.position.set(Math.cos(a) * .25, -.6, Math.sin(a) * .25); pan.add(ch); } const dish = mk(new THREE.CylinderGeometry(.6, .45, .08, 32), G); dish.position.y = -1.2; pan.add(dish); const load = new THREE.Group(); load.position.y = -1.15; pan.add(load); pans.push({ pan, load }); }
  g.userData.pans = pans; g.scale.setScalar(scale); return g;
}
export function bazaar() {
  const g = new THREE.Group(); const awn = [0xc4302b, 0x2a5fb0, 0x0f8b5d, 0xe0a020];
  for (let i = 0; i < 4; i++) { const s = new THREE.Group(); const t = mk(new THREE.BoxGeometry(4, 1, 2), st(0x8a5a2b)); t.position.y = .5; s.add(t);
    for (const [x, z] of [[-1.9, -.9], [1.9, -.9], [-1.9, .9], [1.9, .9]]) { const p = mk(new THREE.CylinderGeometry(.06, .06, 3), st(0x6b4423)); p.position.set(x, 1.5, z); s.add(p); }
    const roof = mk(new THREE.BoxGeometry(4.4, .1, 2.6), st(awn[i])); roof.position.y = 3; roof.rotation.x = .15; s.add(roof);
    for (let k = 0; k < 6; k++) { const f = mk(new THREE.SphereGeometry(.25, 12, 8), st([0xff8a2a, 0x9b2a8a, 0xf4d03a, 0x6ab04c][(i + k) % 4])); f.position.set(-1.4 + k * .55, 1.2, 0); s.add(f); }
    s.position.set(-10 + i * 6.6, 0, -2 - (i % 2) * 2); g.add(s); }
  const b = balance(1.6); b.name = 'bigBalance'; b.position.set(0, 0, 5); g.add(b);
  for (let i = 0; i < 3; i++) { const c = camel(); c.position.set(-10 + i * 5, 0, 10); c.rotation.y = .3; g.add(c); }
  const gate = mk(new THREE.BoxGeometry(10, 8, 2), MD.MAT.brick()); gate.position.set(0, 4, -12); g.add(gate);
  const ar = mk(new THREE.BoxGeometry(4, 6, 2.2), st(0x2a1c12)); ar.position.set(0, 3, -12); g.add(ar);
  return g;
}
/** Ертіс өзені және аспалы көпір (кабельдер — үшбұрыштар) */
export function bridge() {
  const g = new THREE.Group();
  const river = mk(new THREE.PlaneGeometry(60, 12), MD.MAT.water(), false); river.rotation.x = -Math.PI / 2; river.position.set(0, .06, 0); g.add(river);
  const deck = mk(new THREE.BoxGeometry(2.6, .4, 34), st(0x8a8f99, { metalness: .4 })); deck.position.set(0, 3, 0); g.add(deck);
  const rail = glow(0xffd36b, 1.6); for (const x of [-1.3, 1.3]) { const r = mk(new THREE.BoxGeometry(.06, .06, 34), rail, false); r.position.set(x, 3.4, 0); g.add(r); }
  const pyl = mk(new THREE.BoxGeometry(.9, 14, .9), st(0xf4f6fb)); pyl.position.set(0, 7, 0); g.add(pyl);
  const cabM = new THREE.MeshStandardMaterial({ color: 0xd0d8e8, metalness: .9, roughness: .2 });
  for (const s of [-1, 1]) for (let i = 1; i <= 7; i++) { const a = new THREE.Vector3(0, 13.5 - i * .5, 0), b = new THREE.Vector3(0, 3.2, s * i * 2.2); const d = b.clone().sub(a); const c = mk(new THREE.CylinderGeometry(.03, .03, d.length(), 4), cabM, false); c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(c); }
  for (const z of [-15, 15]) { const p = mk(new THREE.BoxGeometry(2.4, 3, 1), st(0xbfc4cc)); p.position.set(0, 1.5, z); g.add(p); }
  const car = V.electroCar(0xc4302b); car.scale.setScalar(.6); car.position.set(0, 3.2, 6); car.name = 'bridgeCar'; g.add(car);
  return g;
}
export function buildSite3(key) {
  switch (key) {
    case 'dastarkhan': return dastarkhan();
    case 'nauryz': return nauryz();
    case 'altybakan': return altybakan();
    case 'archery': return archeryRange();
    case 'asyk': return asykField();
    case 'bayge': return hippodrome();
    case 'tamgaly': return tamgaly();
    case 'caspian': return caspian();
    case 'bazaar': return bazaar();
    case 'bridge': return bridge();
    case 'abai': return MD.buildLandmark('abai');
    case 'peace': return MD.buildLandmark('pyramid');
    case 'charyn': return MD.buildLandmark('canyon_red');
    default: return null;
  }
}

// ======================= ТАПСЫРМА СТАНЦИЯЛАРЫ (әр әлемде әртүрлі) =======================
function labelSprite(num, subject) {
  const sp = AC.textSprite([`${num} · ${subject}`, 'Формула кітабы'], { size: 40, scale: 1, stroke: '#c8963e' }); return sp;
}
/** {g, setOpen(k 0..1), h — белгі биіктігі} */
export function station(type, num, subject) {
  const g = new THREE.Group(); let setOpen = () => {}; let h = 6;
  if (type === 'gate') { const gt = AC.kazakhGate(num, subject); g.add(gt); setOpen = (k) => { for (const { hinge, sx } of gt.userData.leaves) hinge.rotation.y = sx * k * 1.85; }; return { g, setOpen, h: 7.4, own: true }; }
  if (type === 'pyramid') {
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x8fe8ff, metalness: .1, roughness: .05, transparent: true, opacity: .55, emissive: 0x0a5a7a, emissiveIntensity: .5, clearcoat: 1 });
    const base = mk(new THREE.CylinderGeometry(2.9, 3.1, .4, 4), MD.MAT.marble()); base.rotation.y = Math.PI / 4; base.position.y = .2; g.add(base);
    const top = new THREE.Group(); const pyr = mk(new THREE.ConeGeometry(2.6, 3.8, 4), glass); pyr.rotation.y = Math.PI / 4; pyr.position.y = 1.9; top.add(pyr);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(pyr.geometry), new THREE.LineBasicMaterial({ color: 0xffd36b, toneMapped: false })); edges.rotation.y = Math.PI / 4; edges.position.y = 1.9; top.add(edges); top.position.y = .4; g.add(top);
    const core = mk(new THREE.OctahedronGeometry(.6, 0), glow(0xffd36b, 2.5)); core.position.y = 1.6; g.add(core);
    setOpen = (k) => { top.position.y = .4 + k * 3.5; top.rotation.y = k * Math.PI; core.scale.setScalar(1 + k * .8); }; h = 6.5;
  } else if (type === 'portal') {
    const ring = mk(new THREE.TorusGeometry(2.6, .28, 16, 80), MD2.GOLD()); ring.position.y = 3.2; g.add(ring);
    const disk = mk(new THREE.CircleGeometry(2.4, 64), new THREE.MeshBasicMaterial({ color: 0x6a2ad0, transparent: true, opacity: .75, side: THREE.DoubleSide, toneMapped: false }), false); disk.position.y = 3.2; g.add(disk);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const r = mk(new THREE.BoxGeometry(.18, .5, .18), glow(0x5fe3ff, 2)); r.position.set(Math.cos(a) * 2.95, 3.2 + Math.sin(a) * 2.95, 0); r.rotation.z = a; g.add(r); }
    const base = mk(new THREE.BoxGeometry(4.6, .5, 1.6), MD.MAT.marble()); base.position.y = .25; g.add(base);
    setOpen = (k) => { disk.material.color.setRGB(.42 - k * .2, .16 + k * .7, .82 - k * .4); ring.rotation.z = k * Math.PI * 2; }; h = 7.4;
  } else if (type === 'book') {
    const ped = mk(new THREE.CylinderGeometry(1.2, 1.5, 1.6, 8), MD.MAT.marble()); ped.position.y = .8; g.add(ped);
    const cov = new THREE.Group(); cov.position.y = 2.2; g.add(cov);
    const L = mk(new THREE.BoxGeometry(2.2, .2, 3), ph(0x7a1e2c)); L.position.x = -1.1; cov.add(L);
    const pivot = new THREE.Group(); cov.add(pivot); const R = mk(new THREE.BoxGeometry(2.2, .2, 3), ph(0x7a1e2c)); R.position.x = 1.1; pivot.add(R);
    const pages = mk(new THREE.BoxGeometry(4.2, .12, 2.8), st(0xfbf4e2)); pages.position.y = .15; cov.add(pages); pages.visible = false;
    const orn = mk(new THREE.TorusGeometry(.5, .06, 8, 32), MD2.GOLD()); orn.rotation.x = Math.PI / 2; orn.position.set(1.1, .12, 0); pivot.add(orn);
    cov.rotation.x = Math.PI / 4; const lightB = mk(new THREE.CylinderGeometry(.1, 1.6, 4, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), false); lightB.position.y = 4.4; g.add(lightB);
    setOpen = (k) => { pivot.rotation.z = Math.PI * (1 - k) * .99; pages.visible = k > .3; lightB.material.opacity = k * .35; }; setOpen(0); h = 6;
  } else if (type === 'car') {
    const pad = mk(new THREE.CylinderGeometry(3, 3.2, .3, 48), ph(0x1a2a4a, { metalness: .6 })); pad.position.y = .15; g.add(pad);
    const ringL = mk(new THREE.TorusGeometry(3, .06, 8, 64), glow(0x5fe3ff, 2), false); ringL.rotation.x = Math.PI / 2; ringL.position.y = .32; g.add(ringL);
    const car = V.electroCar(0xffc83d); car.scale.setScalar(1.1); car.position.y = .3; car.rotation.y = Math.PI / 2; g.add(car);
    setOpen = (k) => { car.rotation.y = Math.PI / 2 + k * Math.PI * 2; ringL.material.emissive.setRGB(.37 * (1 - k) + .25 * k, .89, 1 - k * .5); }; h = 4.6;
  } else if (type === 'sandyq') {
    const ornT = ctex(256, 128, (c, w, hh) => { c.fillStyle = '#8a1e22'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#ffd36b'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, hh - 16); c.lineWidth = 4; for (let i = 0; i < 4; i++) { const cx = 40 + i * 58; c.beginPath(); c.moveTo(cx, 90); c.bezierCurveTo(cx, 40, cx - 22, 40, cx - 18, 64); c.moveTo(cx, 90); c.bezierCurveTo(cx, 40, cx + 22, 40, cx + 18, 64); c.stroke(); } });
    const M = st(0xffffff, { map: ornT, roughness: .45, metalness: .2 });
    const box = mk(new THREE.BoxGeometry(3.2, 1.6, 2), M); box.position.y = .8; g.add(box);
    const lidP = new THREE.Group(); lidP.position.set(0, 1.6, -1); g.add(lidP);
    const lid = mk(new THREE.BoxGeometry(3.3, .4, 2.1), M); lid.position.set(0, .2, 1); lidP.add(lid);
    const gold = mk(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glow(0xffc83d, 1.4)); gold.scale.set(1.4, .35, .8); gold.position.y = 1.55; g.add(gold); gold.visible = false;
    setOpen = (k) => { lidP.rotation.x = -k * 1.9; gold.visible = k > .2; }; h = 4.4;
  } else if (type === 'crystal') {
    const base = mk(new THREE.CylinderGeometry(1.4, 1.7, .6, 6), MD.MAT.marble()); base.position.y = .3; g.add(base);
    const cr = mk(new THREE.OctahedronGeometry(1.2, 0), ph(0x7f6aff, { metalness: .2, roughness: .05, transparent: true, opacity: .85, emissive: 0x2a1a8a, emissiveIntensity: .6 })); cr.scale.y = 2.2; cr.position.y = 3; cr.name = 'spinc'; g.add(cr);
    setOpen = (k) => { cr.material.color.setRGB(.5 - k * .2, .42 + k * .5, 1 - k * .5); cr.material.emissive.setRGB(.16 - k * .1, .1 + k * .4, .54 - k * .3); cr.position.y = 3 + k * 1.2; }; h = 7.2;
  } else if (type === 'kazan') {
    const kz = MD2.taikazan(); kz.scale.setScalar(1.2); g.add(kz);
    const fire = mk(new THREE.ConeGeometry(.6, 1, 10, 1, true), MD.MAT.holoGold(), false); fire.position.y = .3; g.add(fire);
    const st2 = new THREE.Group(); for (let i = 0; i < 5; i++) { const s = mk(new THREE.SphereGeometry(.35, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0, depthWrite: false }), false); s.position.set((Math.random() - .5), 2.4 + i * .45, (Math.random() - .5)); st2.add(s); } g.add(st2);
    setOpen = (k) => { st2.children.forEach(s => s.material.opacity = k * .45); fire.scale.setScalar(1 + k); }; h = 5;
  }
  const lab = labelSprite(num, subject); lab.position.y = h; g.add(lab);
  return { g, setOpen, h };
}
