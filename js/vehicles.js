// DIGITAL TIME TRAVEL — робот-гид «САНА», саяхатшы-робот, дрон, электрокар (жарқыраған PBR материалдар, анимация).
import * as THREE from 'three';

const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .18, metalness: .1, clearcoat: 1, clearcoatRoughness: .06, ...o });
const metal = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .16, metalness: 1, clearcoat: .6, ...o });
const glow = (c, i = 2.2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i, toneMapped: false });
function m(geo, mat, cast = true) { const o = new THREE.Mesh(geo, mat); o.castShadow = cast; o.receiveShadow = true; return o; }
const GOLDM = () => metal(0xffc83d, { emissive: 0x5a3a00, emissiveIntensity: .3 });

function faceTex(mood = 'smile') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#04121f'; g.fillRect(0, 0, 256, 128);
  g.shadowColor = '#5ff2ff'; g.shadowBlur = 18; g.fillStyle = '#8ff6ff';
  g.beginPath(); g.ellipse(84, 56, 20, 26, 0, 0, 7); g.ellipse(172, 56, 20, 26, 0, 0, 7); g.fill();
  g.strokeStyle = '#8ff6ff'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(128, 78, 22, .35, Math.PI - .35); g.stroke();
  g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(90, 46, 6, 0, 7); g.arc(178, 46, 6, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function screenTex(txt, col = '#ffd36b') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#071a2e'; g.fillRect(0, 0, 128, 128); g.shadowColor = col; g.shadowBlur = 14; g.fillStyle = col;
  g.font = 'italic 700 78px "Noto Serif", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Робот-гид САНА — ұшып жүретін математикалық робот (биіктігі ≈ 1.4) */
export function guideRobot() {
  const g = new THREE.Group(); const core = new THREE.Group(); core.name = 'core'; g.add(core);
  const white = gloss(0xf6f8ff); const teal = gloss(0x17b8c8, { metalness: .3 });
  const body = m(new THREE.SphereGeometry(.42, 48, 32), white); body.scale.set(1, 1.08, 1); body.position.y = .55; core.add(body);
  const belly = m(new THREE.CircleGeometry(.2, 32), new THREE.MeshStandardMaterial({ map: screenTex('π'), emissive: 0xffffff, emissiveMap: screenTex('π'), emissiveIntensity: .9, toneMapped: false })); belly.position.set(0, .55, .43); core.add(belly);
  const head = new THREE.Group(); head.name = 'head'; head.position.y = 1.15; core.add(head);
  const skull = m(new THREE.SphereGeometry(.36, 48, 32), white); skull.scale.set(1.2, .95, 1); head.add(skull);
  const visor = m(new THREE.SphereGeometry(.3, 48, 24, -.95, 1.9, 1.0, 1.1), new THREE.MeshStandardMaterial({ map: faceTex(), emissive: 0xffffff, emissiveMap: faceTex(), emissiveIntensity: 1.1, roughness: .1, toneMapped: false })); visor.scale.set(1.24, 1, 1.06); visor.position.z = .02; head.add(visor);
  for (const sx of [-1, 1]) { const ear = m(new THREE.CylinderGeometry(.1, .1, .08, 24), teal); ear.rotation.z = Math.PI / 2; ear.position.x = sx * .44; head.add(ear); const el = m(new THREE.SphereGeometry(.04, 12, 8), glow(0x5ff2ff), false); el.position.x = sx * .49; head.add(el); }
  const ant = m(new THREE.CylinderGeometry(.015, .015, .28), metal(0xd0d8e8)); ant.position.y = .42; head.add(ant);
  const bulb = m(new THREE.SphereGeometry(.06, 16, 12), glow(0xffc83d, 3), false); bulb.position.y = .58; bulb.name = 'bulb'; head.add(bulb);
  // үкі — қазақы белгі
  for (let i = 0; i < 4; i++) { const f = m(new THREE.ConeGeometry(.02, .22, 5), gloss(0xffffff)); f.position.set(.12 + i * .02, .38, -.05); f.rotation.z = -.3 + i * .12; head.add(f); }
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.name = sx < 0 ? 'armL' : 'armR'; arm.position.set(sx * .45, .7, 0); core.add(arm);
    const up = m(new THREE.CapsuleGeometry(.06, .3, 4, 12), teal); up.position.set(sx * .05, -.18, 0); up.rotation.z = sx * .3; arm.add(up);
    const hand = m(new THREE.SphereGeometry(.085, 16, 12), white); hand.position.set(sx * .12, -.4, 0); arm.add(hand);
  }
  // қолындағы циркуль (оң қолы)
  const comp = new THREE.Group(); comp.name = 'compass';
  for (const s of [-1, 1]) { const leg = m(new THREE.CylinderGeometry(.012, .006, .42), GOLDM()); leg.position.set(s * .06, -.2, 0); leg.rotation.z = s * .28; comp.add(leg); }
  comp.position.set(.18, -.42, .05); g.getObjectByName('armR').add(comp);
  // ұшу сақиналары + жет
  const r1 = m(new THREE.TorusGeometry(.6, .025, 8, 64), GOLDM(), false); r1.rotation.x = Math.PI / 2; r1.position.y = .55; r1.name = 'ring1'; core.add(r1);
  const r2 = m(new THREE.TorusGeometry(.68, .015, 8, 64), glow(0x5ff2ff, 1.6), false); r2.rotation.x = Math.PI / 2 + .35; r2.position.y = .55; r2.name = 'ring2'; core.add(r2);
  const jet = m(new THREE.ConeGeometry(.16, .4, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x6ff6ff, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), false); jet.rotation.x = Math.PI; jet.position.y = .02; jet.name = 'jet'; core.add(jet);
  const nozzle = m(new THREE.CylinderGeometry(.13, .17, .12, 24), metal(0xb8c4d8)); nozzle.position.y = .16; core.add(nozzle);
  g.userData.kind = 'guide';
  return g;
}
export function animateGuide(g, t, talking = false) {
  const c = g.getObjectByName('core'); if (!c) return;
  c.position.y = Math.sin(t * 2.1) * .08; c.rotation.z = Math.sin(t * 1.3) * .05;
  const r1 = c.getObjectByName('ring1'), r2 = c.getObjectByName('ring2'); if (r1) r1.rotation.z = t * 1.4; if (r2) r2.rotation.z = -t * 2;
  const h = c.getObjectByName('head'); if (h) { h.rotation.y = Math.sin(t * .8) * .25; h.rotation.x = talking ? Math.sin(t * 9) * .05 : 0; }
  const aR = c.getObjectByName('armR'), aL = c.getObjectByName('armL');
  if (aR) aR.rotation.z = talking ? .5 + Math.sin(t * 4) * .35 : .15 + Math.sin(t * 2) * .08;
  if (aL) aL.rotation.z = talking ? -.3 - Math.sin(t * 3) * .25 : -.15;
  const j = c.getObjectByName('jet'); if (j) j.scale.y = 1 + Math.sin(t * 30) * .15;
  const b = c.getObjectByName('bulb'); if (b) b.material.emissiveIntensity = 2 + Math.sin(t * 6) * 1;
}

/** Саяхатшы-робот (ойыншы) — жүретін робот-бала, кеудесінде экран (биіктігі ≈ 1.6) */
export function travelerRobot(color = 0x2a7fff, small = false) {
  const g = new THREE.Group(); const body = new THREE.Group(); body.name = 'body'; g.add(body);
  const white = gloss(0xf4f6fb); const col = gloss(color, { metalness: .35 }); const dark = metal(0x2a3346);
  const torso = m(new THREE.CapsuleGeometry(.3, .32, 8, 24), white); torso.position.y = .95; torso.scale.set(1.1, 1, .85); body.add(torso);
  const chest = m(new THREE.PlaneGeometry(.3, .24), new THREE.MeshStandardMaterial({ map: screenTex('Σ', '#7ff6ff'), emissive: 0xffffff, emissiveMap: screenTex('Σ', '#7ff6ff'), emissiveIntensity: 1, toneMapped: false })); chest.position.set(0, 1.0, .275); body.add(chest);
  const belt = m(new THREE.TorusGeometry(.31, .035, 8, 32), GOLDM()); belt.rotation.x = Math.PI / 2; belt.position.y = .74; belt.scale.set(1.1, .85, 1); body.add(belt);
  const head = new THREE.Group(); head.name = 'head'; head.position.y = 1.5; body.add(head);
  const sk = m(new THREE.BoxGeometry(.5, .42, .44, 4, 4, 4), white); head.add(sk);
  // жұмсақ бұрыш
  const p = sk.geometry.attributes.position; const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); v.lerp(n.multiplyScalar(v.length()), .35); p.setXYZ(i, v.x, v.y, v.z); } sk.geometry.computeVertexNormals();
  const vis = m(new THREE.PlaneGeometry(.4, .24), new THREE.MeshStandardMaterial({ map: faceTex(), emissive: 0xffffff, emissiveMap: faceTex(), emissiveIntensity: 1, toneMapped: false })); vis.position.set(0, 0, .225); head.add(vis);
  const cap = m(new THREE.SphereGeometry(.23, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), col); cap.scale.set(1.15, .55, 1.05); cap.position.y = .2; head.add(cap); // тақия-шлем
  for (let i = 0; i < 4; i++) { const f = m(new THREE.ConeGeometry(.018, .2, 5), gloss(0xffffff)); f.position.set(0, .36, -.02); f.rotation.z = (i - 1.5) * .25; head.add(f); }
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.name = sx < 0 ? 'armL' : 'armR'; arm.position.set(sx * .4, 1.18, 0); body.add(arm);
    const a = m(new THREE.CapsuleGeometry(.07, .32, 4, 10), col); a.position.y = -.2; arm.add(a);
    const h = m(new THREE.SphereGeometry(.08, 14, 10), white); h.position.y = -.42; arm.add(h);
    const leg = new THREE.Group(); leg.name = sx < 0 ? 'legL' : 'legR'; leg.position.set(sx * .15, .62, 0); g.add(leg);
    const l = m(new THREE.CapsuleGeometry(.085, .3, 4, 10), dark); l.position.y = -.24; leg.add(l);
    const foot = m(new THREE.BoxGeometry(.18, .1, .28), col); foot.position.set(0, -.52, .04); leg.add(foot);
    const fl = m(new THREE.BoxGeometry(.14, .02, .2), glow(0x5ff2ff, 2), false); fl.position.set(0, -.575, .04); leg.add(fl);
  }
  const pack = m(new THREE.BoxGeometry(.36, .4, .16), col); pack.position.set(0, 1.0, -.3); body.add(pack);
  for (const sx of [-1, 1]) { const th = m(new THREE.CylinderGeometry(.05, .07, .12, 12), metal(0xc0c8d8)); th.position.set(sx * .1, .74, -.32); body.add(th); }
  if (small) { g.getObjectByName('legL').visible = false; g.getObjectByName('legR').visible = false; }
  g.userData.kind = 'robot';
  return g;
}
export function animateTraveler(g, t, moving = 0) {
  const b = g.getObjectByName('body'); if (!b) return; const w = t * 9;
  b.position.y = moving ? Math.abs(Math.sin(w)) * .06 * moving : Math.sin(t * 2) * .015;
  const L = g.getObjectByName('legL'), R = g.getObjectByName('legR'), aL = b.getObjectByName('armL'), aR = b.getObjectByName('armR');
  if (L) L.rotation.x = Math.sin(w) * .7 * moving; if (R) R.rotation.x = -Math.sin(w) * .7 * moving;
  if (aL) aL.rotation.x = -Math.sin(w) * .6 * moving; if (aR) aR.rotation.x = Math.sin(w) * .6 * moving;
  const h = b.getObjectByName('head'); if (h) h.rotation.y = moving ? 0 : Math.sin(t * .7) * .3;
}

/** Квадрокоптер-дрон (ені ≈ 2.2) — үстінде робот-саяхатшы отырады */
export function drone() {
  const g = new THREE.Group(); const fr = new THREE.Group(); fr.name = 'frame'; g.add(fr);
  const white = gloss(0xf4f7fb); const carbon = metal(0x1c2333, { roughness: .3 });
  const shell = m(new THREE.SphereGeometry(.55, 48, 24), white); shell.scale.set(1.15, .42, 1.4); fr.add(shell);
  const stripe = m(new THREE.TorusGeometry(.62, .03, 8, 64), GOLDM()); stripe.rotation.x = Math.PI / 2; stripe.scale.set(1.08, 1.3, 1); fr.add(stripe);
  const cam = m(new THREE.SphereGeometry(.16, 24, 16), carbon); cam.position.set(0, -.22, .55); fr.add(cam);
  const lens = m(new THREE.CircleGeometry(.08, 24), glow(0x3fd0ff, 1.5), false); lens.position.set(0, -.22, .71); fr.add(lens);
  g.userData.rotors = [];
  for (const [x, z, c] of [[-1, 1, 0xff3b3b], [1, 1, 0x3bff7a], [-1, -1, 0xff3b3b], [1, -1, 0x3bff7a]]) {
    const arm = m(new THREE.CylinderGeometry(.05, .05, 1.1, 10), carbon); arm.rotation.z = Math.PI / 2; arm.rotation.y = Math.atan2(z, x) * -1; arm.position.set(x * .48, .05, z * .48); fr.add(arm);
    const mot = m(new THREE.CylinderGeometry(.11, .13, .16, 20), metal(0xd7dde8)); mot.position.set(x * .9, .12, z * .9); fr.add(mot);
    const led = m(new THREE.SphereGeometry(.05, 12, 8), glow(c, 3), false); led.position.set(x * .9, -.02, z * .9); fr.add(led);
    const rot = new THREE.Group(); rot.position.set(x * .9, .24, z * .9);
    for (let i = 0; i < 2; i++) { const bl = m(new THREE.BoxGeometry(.9, .015, .07), carbon, false); bl.rotation.y = i * Math.PI / 2; rot.add(bl); }
    const disc = m(new THREE.CircleGeometry(.47, 32), new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }), false); disc.rotation.x = -Math.PI / 2; rot.add(disc);
    const guard = m(new THREE.TorusGeometry(.5, .022, 6, 40), glow(0x5ff2ff, 1.4), false); guard.rotation.x = Math.PI / 2; guard.position.set(x * .9, .24, z * .9); fr.add(guard);
    fr.add(rot); g.userData.rotors.push(rot);
  }
  for (const sx of [-1, 1]) { const sk = m(new THREE.TorusGeometry(.5, .03, 6, 24, Math.PI), carbon); sk.position.set(sx * .3, -.25, 0); sk.rotation.set(Math.PI, Math.PI / 2, 0); sk.scale.set(1.2, .4, 1); fr.add(sk); }
  const rider = travelerRobot(0x2a7fff, true); rider.scale.setScalar(.5); rider.position.set(0, .03, -.05); rider.name = 'rider'; fr.add(rider);
  g.userData.kind = 'drone';
  return g;
}
export function animateDrone(g, t, speed = 0, turn = 0) {
  for (const r of g.userData.rotors || []) r.rotation.y += .9 + speed * .002;
  const f = g.getObjectByName('frame'); if (f) { f.position.y = Math.sin(t * 3) * .05; f.rotation.x = Math.min(.3, speed / 300); f.rotation.z = -turn * .25; }
}

/** Электрокар (ұзындығы ≈ 3.2), алдыңғы жағы +Z */
export function electroCar(color = 0x0b5fd8) {
  const g = new THREE.Group(); const bodyG = new THREE.Group(); bodyG.name = 'carbody'; g.add(bodyG);
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: .7, roughness: .18, clearcoat: 1, clearcoatRoughness: .03, iridescence: .3 });
  const s = new THREE.Shape(); // бүйір профилі (z — ұзындық, y — биіктік)
  s.moveTo(-1.6, .28); s.lineTo(1.5, .28); s.quadraticCurveTo(1.72, .3, 1.68, .55); s.quadraticCurveTo(1.5, .72, .7, .8); s.quadraticCurveTo(.2, 1.25, -.5, 1.22); s.quadraticCurveTo(-1.3, 1.15, -1.55, .8); s.quadraticCurveTo(-1.7, .55, -1.6, .28);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 6, curveSegments: 24 });
  geo.translate(0, 0, -.75); geo.rotateY(-Math.PI / 2); // профиль → +Z алға
  const body = m(geo, paint); bodyG.add(body);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a1a2e, metalness: .3, roughness: .02, clearcoat: 1, transparent: true, opacity: .72 });
  const cab = m(new THREE.SphereGeometry(.62, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass); cab.scale.set(1.15, .62, 1.55); cab.position.set(0, .98, -.15); bodyG.add(cab);
  const front = m(new THREE.BoxGeometry(1.35, .05, .04), glow(0x7ff6ff, 3), false); front.position.set(0, .62, 1.72); bodyG.add(front);
  const rear = m(new THREE.BoxGeometry(1.4, .06, .04), glow(0xff2a4a, 3), false); rear.position.set(0, .72, -1.72); bodyG.add(rear);
  for (const sx of [-1, 1]) { const side = m(new THREE.BoxGeometry(.03, .03, 2.6), glow(0x5ff2ff, 1.8), false); side.position.set(sx * .9, .42, 0); bodyG.add(side); }
  // алтын ою-өрнек жолағы (қошқар мүйіз)
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'); x.fillStyle = 'rgba(0,0,0,0)'; x.fillRect(0, 0, 512, 64); x.strokeStyle = '#ffd36b'; x.lineWidth = 5;
  for (let i = 0; i < 8; i++) { const cx = 32 + i * 64; x.beginPath(); x.moveTo(cx, 50); x.bezierCurveTo(cx, 10, cx - 26, 10, cx - 22, 32); x.moveTo(cx, 50); x.bezierCurveTo(cx, 10, cx + 26, 10, cx + 22, 32); x.stroke(); }
  const ot = new THREE.CanvasTexture(c); ot.colorSpace = THREE.SRGBColorSpace;
  for (const sx of [-1, 1]) { const dec = m(new THREE.PlaneGeometry(2.4, .3), new THREE.MeshStandardMaterial({ map: ot, transparent: true, metalness: 1, roughness: .2, emissive: 0x7a5200, emissiveMap: ot, emissiveIntensity: .8 }), false); dec.position.set(sx * .885, .6, 0); dec.rotation.y = sx * Math.PI / 2; bodyG.add(dec); }
  g.userData.wheels = [];
  const tire = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: .8 }); const rim = metal(0xdfe6f0);
  for (const [sx, z] of [[-1, 1.05], [1, 1.05], [-1, -1.05], [1, -1.05]]) {
    const w = new THREE.Group(); w.position.set(sx * .84, .36, z); const sp0 = new THREE.Group(); sp0.name = 'spin'; w.add(sp0); const wadd = w; const w2 = { add: (o) => sp0.add(o) };
    const t = m(new THREE.TorusGeometry(.26, .11, 12, 32), tire); t.rotation.y = Math.PI / 2; w2.add(t);
    const r = m(new THREE.CylinderGeometry(.2, .2, .12, 24), rim); r.rotation.z = Math.PI / 2; w2.add(r);
    for (let i = 0; i < 5; i++) { const sp = m(new THREE.BoxGeometry(.13, .035, .3), rim); sp.rotation.x = i / 5 * Math.PI * 2; sp.position.x = sx * .03; w2.add(sp); }
    const hub = m(new THREE.CircleGeometry(.07, 16), glow(0x5ff2ff, 2), false); hub.position.x = sx * .07; hub.rotation.y = sx * Math.PI / 2; w2.add(hub);
    g.add(wadd); g.userData.wheels.push(wadd);
  }
  const rider = travelerRobot(0x2a7fff, true); rider.scale.setScalar(.48); rider.position.set(0, .45, -.1); bodyG.add(rider);
  g.userData.kind = 'car';
  return g;
}
export function animateCar(g, dt, speedKmh = 0, turn = 0) {
  const rot = speedKmh / 3.6 * dt / .37 * .25; for (const w of g.userData.wheels || []) w.getObjectByName('spin').rotation.x += rot;
  const b = g.getObjectByName('carbody'); if (b) { b.rotation.z = -turn * .04 * Math.min(1, speedKmh / 60); b.position.y = Math.sin(performance.now() / 90) * .004 * Math.min(1, speedKmh / 20); }
  const fw = g.userData.wheels; if (fw) { fw[0].rotation.y = fw[1].rotation.y = turn * .35; }
}

/** 3D айналмалы ұшқындар (жарқырау эффекті) */
export function sparkles(n = 120, R = 3, H = 3, color = 0xffe9a8) {
  const geo = new THREE.BufferGeometry(); const p = [], ph = [];
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * R; p.push(Math.cos(a) * r, Math.random() * H, Math.sin(a) * r); ph.push(Math.random() * 6.283); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(color) }, sz: { value: 34 } },
    vertexShader: 'attribute float ph; uniform float t, sz; varying float vA; void main(){ vec3 q = position; q.y += mod(t*.35 + ph, 1.0) * .6; vec4 mv = modelViewMatrix*vec4(q,1.); vA = pow(.5+.5*sin(t*3.+ph*7.), 3.); gl_PointSize = sz * (0.4+vA) / -mv.z; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 c; varying float vA; void main(){ vec2 d = gl_PointCoord-.5; float r = length(d); float star = max(0., 1.-abs(d.x)*14.)*max(0.,1.-abs(d.y)*2.) + max(0., 1.-abs(d.y)*14.)*max(0.,1.-abs(d.x)*2.); float a = (smoothstep(.5,.0,r)*.6 + star) * vA; gl_FragColor = vec4(c*2.2, a); }' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.userData.sparkle = true; return pts;
}
