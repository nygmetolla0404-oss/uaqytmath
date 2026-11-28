// DIGITAL TIME TRAVEL — 3D симуляторлар (әлемдерде және Зертханада): садақ ату, алтыбақан, бәйге, асық, таразы,
// еркін түсу, ерітінді, иінтірек, тығыздық, бәліш бөлу. Әр симулятор: {group, view, focus, params, run(p, onUpd, onDone), set(p), update(dt)}.
import * as THREE from 'three';
import * as AC from './actors.js';
import * as MD from './models.js';
import * as MD2 from './models2.js';
import * as M3 from './models3.js';

const G = 10; // g ≈ 10 м/с²
const ph = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .8, ...o });
const glowM = (c, i = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i, toneMapped: false });
function mk(geo, m) { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; return o; }
const r1 = (x, d = 1) => Number(x).toLocaleString('ru-RU', { maximumFractionDigits: d });
function board(lines) { const s = AC.textSprite(lines, { size: 40, scale: 1.1, stroke: '#14a3a6' }); return s; }
function setBoard(grp, old, lines, pos) { if (old) grp.remove(old); const b = board(lines); b.position.copy(pos); grp.add(b); return b; }
function trail(pts, col = 0xffd36b) { const g = new THREE.BufferGeometry().setFromPoints(pts); return new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, toneMapped: false })); }

export const SIM_INFO = {
  archery: { t: 'Садақ ату', ic: '🏹', params: [{ id: 'a', l: 'Ату бұрышы α', min: 10, max: 80, step: 1, v: 45, u: '°' }, { id: 'v', l: 'Оқтың жылдамдығы v', min: 10, max: 40, step: 1, v: 28, u: 'м/с' }], btn: 'Атып көр!', goal: 'Оқ нысанаға тиетіндей бұрыш пен жылдамдықты таңда. Формула: R ≈ v²·sin 2α : g' },
  swing: { t: 'Алтыбақан', ic: '🎠', params: [{ id: 'a', l: 'Бастапқы бұрыш θ', min: 10, max: 60, step: 1, v: 35, u: '°' }, { id: 'L', l: 'Арқан ұзындығы L', min: 2, max: 8, step: .5, v: 4, u: 'м' }], btn: 'Тербелту', goal: 'Тербеліс периоды T = 2π√(L : g) бұрышқа тәуелді ме? Тексеріп көр!' },
  race: { t: 'Бәйге', ic: '🐎', params: [{ id: 'v', l: 'Сенің тұлпарыңның жылдамдығы', min: 30, max: 70, step: 1, v: 52, u: 'км/сағ' }], btn: 'Бәйгені бастау', goal: 'Қашықтық 3 км. t = s : v. Қай жылдамдықта бірінші келесің?' },
  asyk: { t: 'Асық ату', ic: '🦴', params: [{ id: 'n', l: 'Лақтыру саны', min: 1, max: 100, step: 1, v: 10, u: 'рет' }], btn: 'Лақтыру', goal: 'Асықтың 4 жағы: алшы, тәйкі, бүк, шік. Жиілігін (%) есепте: m : n · 100%' },
  scales: { t: 'Таразы', ic: '⚖️', params: [{ id: 'w', l: 'Оң табаққа салынған гір', min: 0, max: 20, step: 1, v: 0, u: 'кг' }], btn: 'Тексеру', goal: 'Сол табақтағы жәшіктің массасы x белгісіз. Таразыны теңестіріп, x-ті тап: x = …' },
  drop: { t: 'Еркін түсу', ic: '🪨', params: [{ id: 'h', l: 'Биіктік h', min: 5, max: 125, step: 5, v: 45, u: 'м' }], btn: 'Тасты тастау', goal: 't = √(2h : g), v = g·t (g ≈ 10 м/с²)' },
  solution: { t: 'Ерітінді (химия)', ic: '🧪', params: [{ id: 's', l: 'Тұз массасы', min: 5, max: 100, step: 5, v: 20, u: 'г' }, { id: 'w', l: 'Су массасы', min: 50, max: 500, step: 10, v: 180, u: 'г' }], btn: 'Араластыру', goal: 'Массалық үлес: ω = m(тұз) : (m(тұз) + m(су)) · 100%' },
  lever: { t: 'Иінтірек (физика)', ic: '🔧', params: [{ id: 'F', l: 'Оң жақтағы күш F₂', min: 5, max: 60, step: 5, v: 20, u: 'Н' }, { id: 'l', l: 'Оң иін l₂', min: .5, max: 4, step: .5, v: 2, u: 'м' }], btn: 'Тексеру', goal: 'Сол жақта F₁ = 30 Н, l₁ = 2 м. Тепе-теңдік: F₁·l₁ = F₂·l₂' },
  density: { t: 'Тығыздық', ic: '🧊', params: [{ id: 'm', l: 'Дененің массасы m', min: 100, max: 2000, step: 100, v: 600, u: 'г' }, { id: 'V', l: 'Дененің көлемі V', min: 200, max: 1500, step: 100, v: 1000, u: 'см³' }], btn: 'Суға салу', goal: 'ρ = m : V. Су: 1 г/см³. Дене батады ма, қалқиды ма?' },
  cake: { t: 'Бәліш бөлу', ic: '🥧', params: [{ id: 'n', l: 'Неше тең бөлікке бөлеміз (n)', min: 2, max: 12, step: 1, v: 8, u: '' }, { id: 'k', l: 'Неше бөлігін береміз (k)', min: 0, max: 12, step: 1, v: 3, u: '' }], btn: 'Кесу', goal: 'Бөлшек k/n, пайыз k : n · 100%, бір бөліктің бұрышы 360° : n' },
};

/** S — әлем сахнасы, A — арена орталығы, ctx — {site, horseClone, k} */
export function buildSim(type, S, A, ctx) {
  const grp = new THREE.Group(); grp.position.copy(A); S.add(grp);
  const H = { type, grp, update() {}, set() {}, run() {}, dispose() { S.remove(grp); } };
  const bpos = new THREE.Vector3(0, 6.5, 0); let brd = null; const B = (lines, pos = bpos) => { brd = setBoard(grp, brd, lines, pos); };
  const ped = mk(new THREE.CylinderGeometry(9, 9.3, .2, 64), ph(0x1a2a4a, { metalness: .5 })); ped.position.y = .1; grp.add(ped);
  const rim = mk(new THREE.TorusGeometry(9, .08, 8, 96), glowM(0x5fe3ff, 1.4)); rim.rotation.x = Math.PI / 2; rim.position.y = .22; grp.add(rim);
  H.focus = A.clone().add(new THREE.Vector3(0, 2.2, 0)); H.view = A.clone().add(new THREE.Vector3(0, 8, 16));

  if (type === 'archery') {
    ped.visible = rim.visible = false; const s = .2; const x0 = -12; const y0 = 1.6 * s * 5;
    const bw = M3.bow(); bw.scale.setScalar(1.3); bw.position.set(x0, 2, 0); bw.rotation.y = Math.PI / 2; grp.add(bw);
    const plat = mk(new THREE.CylinderGeometry(1.4, 1.6, .4, 8), MD.MAT.marble()); plat.position.set(x0, .2, 0); grp.add(plat);
    const D = [50, 70, 90][Math.floor(Math.random() * 3)]; const tgt = M3.target(1.4); tgt.position.set(x0 + D * s, 1.6, 0); tgt.rotation.y = -Math.PI / 2 + .7; grp.add(tgt);
    for (let m = 0; m <= 120; m += 10) { const t = mk(new THREE.BoxGeometry(.05, .04, m % 50 ? .6 : 1.4), glowM(0xffd36b, 1.2)); t.position.set(x0 + m * s, .05, 2.6); grp.add(t); if (m % 20 === 0) { const l = AC.textSprite(`${m} м`, { size: 34, scale: .6 }); l.position.set(x0 + m * s, .7, 3.4); grp.add(l); } }
    const ar = M3.arrow(); ar.scale.setScalar(1.2); ar.position.set(x0, 2, 0); ar.rotation.y = Math.PI / 2; grp.add(ar);
    H.view = A.clone().add(new THREE.Vector3(2, 9, 22)); H.focus = A.clone().add(new THREE.Vector3(1, 3, 0));
    B([`Нысана: ${D} м`, 'α мен v таңда'], new THREE.Vector3(x0 + D * s, 5, 0)); H.D = D;
    let F = null, line = null;
    H.run = (p, upd, done) => {
      const a = p.a * Math.PI / 180, v = p.v; F = { t: 0, a, v, pts: [], done, upd }; if (line) grp.remove(line);
    };
    H.update = (dt) => {
      if (!F) return; F.t += dt * 1.2; const t = F.t; const xm = F.v * Math.cos(F.a) * t, ym = 1.6 + F.v * Math.sin(F.a) * t - G * t * t / 2;
      const P = new THREE.Vector3(x0 + xm * s, Math.max(0, ym) * s * 1.25 + .4, 0); ar.position.copy(P); const vy = F.v * Math.sin(F.a) - G * t; ar.rotation.set(0, Math.PI / 2, 0); ar.rotateX(-Math.atan2(vy, F.v * Math.cos(F.a)));
      F.pts.push(P.clone()); if (line) grp.remove(line); line = trail(F.pts); grp.add(line); F.upd?.({ t, x: xm, y: Math.max(0, ym) });
      const hitT = Math.abs(xm - D) < 2.2 && ym > 0 && ym < 3.2; // нысана биіктігі ≈ 0–3 м
      if (ym <= 0 || hitT || xm > 140) { const R = xm; const ok = hitT; const T = t; const Hm = 1.6 + (F.v * Math.sin(F.a)) ** 2 / (2 * G); const R0 = F.v ** 2 * Math.sin(2 * F.a) / G;
        B([ok ? '🎯 Нысанаға тиді!' : `R ≈ ${r1(R)} м`, `t ≈ ${r1(T)} с · hmax ≈ ${r1(Hm)} м`], new THREE.Vector3(x0 + D * s, 5, 0));
        const d = F.done; F = null; d?.({ ok, lines: [`Ұшу қашықтығы ≈ ${r1(R)} м (формула бойынша R₀ = v²·sin2α : g ≈ ${r1(R0)} м)`, `Ұшу уақыты ≈ ${r1(T)} с`, `Ең үлкен биіктік ≈ ${r1(Hm)} м`, ok ? '🎯 Дәл тидің!' : (R < D ? 'Оқ жетпеді — v немесе α-ны өзгерт' : 'Оқ асып кетті — v-ны азайт')] }); }
    };
  } else if (type === 'swing') {
    const sw = ctx.site?.getObjectByName('swing'); ped.visible = rim.visible = false;
    H.view = ctx.siteCenter.clone().add(new THREE.Vector3(10, 9, 30)); H.focus = ctx.siteCenter.clone().add(new THREE.Vector3(0, 5, 0));
    let F = null; H.run = (p, upd, done) => { const T = 2 * Math.PI * Math.sqrt(p.L / G); F = { t: 0, th: p.a * Math.PI / 180, T, L: p.L, upd, done }; };
    H.update = (dt) => { if (!F) return; F.t += dt; const ang = F.th * Math.cos(2 * Math.PI * F.t / F.T); if (sw) sw.rotation.x = ang; F.upd?.({ t: F.t, n: Math.floor(F.t / F.T) });
      if (F.t > F.T * 3) { if (sw) sw.rotation.x = 0; const h = F.L * (1 - Math.cos(F.th)); const v = Math.sqrt(2 * G * h); const d = F.done; const T = F.T; F = null; d?.({ ok: true, lines: [`3 толық тербеліс: ${r1(T * 3)} с`, `Период T = 2π√(L : g) ≈ ${r1(T, 2)} с`, `Көтерілу биіктігі h = L(1 − cos θ) ≈ ${r1(h, 2)} м`, `Ең төменгі нүктедегі жылдамдық v = √(2gh) ≈ ${r1(v)} м/с`, 'Ескерту: кіші бұрыштарда T бұрышқа тәуелді емес!'] }); } };
  } else if (type === 'race') {
    ped.visible = rim.visible = false; const tr = ctx.site?.userData.track || { rx: 21, rz: 15 }; const k = ctx.k; const C = ctx.siteCenter;
    const horses = [0, 1, 2].map(i => { const h = ctx.horseClone(1.8); ctx.S.add(h.g); if (h.mixer) h.mixer.timeScale = 0; return h; }); H.dispose = () => { S.remove(grp); horses.forEach(h => { ctx.S.remove(h.g); ctx.dropMixer(h.mixer); }); };
    const place = (h, f, lane) => { const a = -Math.PI / 2 + f * Math.PI * 2; const rx = tr.rx * k + (lane - 1) * 1.6, rz = tr.rz * k + (lane - 1) * 1.6; h.g.position.set(C.x + Math.cos(a) * rx, 0, C.z + Math.sin(a) * rz); const dx = -Math.sin(a) * rx, dz = Math.cos(a) * rz; h.g.rotation.y = Math.atan2(dx, dz); };
    horses.forEach((h, i) => place(h, 0, i));
    const tag = (i, t) => { const s = AC.textSprite(t, { size: 36, scale: .8, stroke: ['#ffd36b', '#5fe3ff', '#ff8a8a'][i] }); s.position.y = 3.4 / 1.8; return s; };
    horses.forEach((h, i) => h.g.add(tag(i, ['Сенің тұлпарың', 'Ақбоз · 48 км/сағ', 'Торы · 56 км/сағ'][i])));
    H.view = C.clone().add(new THREE.Vector3(0, 30, 36)); H.focus = C.clone().add(new THREE.Vector3(0, 0, 4));
    let F = null; const DIST = 3; H.run = (p, upd, done) => { F = { t: 0, v: [p.v, 48, 56], upd, done, fin: [] }; horses.forEach(h => { if (h.mixer) h.mixer.timeScale = 1.4; }); };
    H.update = (dt) => { if (!F) return; F.t += dt; const simH = F.t * 27 / 3600; // 1 нақты с = 27 с жарыс
      F.v.forEach((v, i) => { const f = Math.min(1, v * simH / DIST); place(horses[i], f, i); if (f >= 1 && !F.fin.includes(i)) F.fin.push(i); });
      F.upd?.({ t: simH * 60 }); if (F.fin.length === 3) { horses.forEach(h => { if (h.mixer) h.mixer.timeScale = 0; }); const vv = F.v; const tm = F.v.map(v => DIST / v * 60); const order = [0, 1, 2].sort((a, b) => tm[a] - tm[b]); const d = F.done; F = null;
        d?.({ ok: order[0] === 0, lines: [`Сенің тұлпарың (${vv[0]} км/сағ): t = 3 : ${vv[0]} · 60 ≈ ${r1(tm[0], 2)} мин`, `Ақбоз (48 км/сағ): ${r1(tm[1], 2)} мин`, `Торы (56 км/сағ): ${r1(tm[2], 2)} мин`, order[0] === 0 ? '🏆 Сен бірінші келдің!' : `Орның: ${order.indexOf(0) + 1}. Жылдамдықты арттырып көр!`] }); } };
  } else if (type === 'asyk') {
    const bone = M3.asykBone(0xe0a848); bone.scale.setScalar(2.2); bone.position.y = 1.2; grp.add(bone);
    const sides = [['Алшы', .1], ['Тәйкі', .1], ['Бүк', .4], ['Шік', .4]]; const cnt = [0, 0, 0, 0]; let N = 0;
    const rot = [[0, 0, 0], [Math.PI, 0, 0], [Math.PI / 2, 0, 0], [-Math.PI / 2, 0, 0]];
    const pick = () => { let r = Math.random(), i = 0; while (r > sides[i][1] && i < 3) { r -= sides[i][1]; i++; } return i; };
    B(['Асық жиілігі', 'Лақтырып көр!']); let F = null;
    H.run = (p, upd, done) => { let last = 0; for (let i = 0; i < p.n; i++) { last = pick(); cnt[last]++; N++; } F = { t: 0, last, done }; };
    H.update = (dt) => { if (!F) { bone.rotation.y += dt * .5; return; } F.t += dt; if (F.t < 1.2) { bone.position.y = 1.2 + Math.sin(F.t / 1.2 * Math.PI) * 4; bone.rotation.x += dt * 14; bone.rotation.z += dt * 9; } else { bone.position.y = 1.2; const [x, y, z] = rot[F.last]; bone.rotation.set(x, bone.rotation.y, z);
      const lines = sides.map(([n], i) => `${n}: ${cnt[i]} рет · ${r1(cnt[i] / N * 100)}%`); B([`Барлығы n = ${N}`, ...lines]); const d = F.done; const l = F.last; F = null; d?.({ ok: true, lines: [`Соңғы лақтыру: ${sides[l][0]}`, ...lines, 'Жиілік = m : n · 100%. Неғұрлым көп лақтырсаң, жиілік тұрақтырақ болады.'] }); } };
  } else if (type === 'scales') {
    const b = M3.balance(2.4); grp.add(b); const pans = b.userData.pans; const beam = b.getObjectByName('beam');
    const X = 3 + Math.floor(Math.random() * 12); const box = mk(new THREE.BoxGeometry(.7, .7, .7), ph(0x8a5a2b)); box.position.y = .35; pans[0].load.add(box);
    const xl = AC.textSprite('x', { size: 60, scale: .6 }); xl.position.y = 1.1; pans[0].load.add(xl);
    let W = 0; const weights = []; const target = { a: 0, cur: 0 };
    H.set = (p) => { W = p.w; weights.forEach(w => pans[1].load.remove(w)); weights.length = 0; let rest = W, y = 0; for (const d of [10, 5, 2, 1]) while (rest >= d) { rest -= d; const s = .22 + d * .025; const m = mk(new THREE.CylinderGeometry(s, s, s * 1.2, 20), MD2.GOLD()); m.position.y = y + s * .6; y += s * 1.2; pans[1].load.add(m); weights.push(m); const l = AC.textSprite(`${d}`, { size: 40, scale: .3 }); l.position.set(0, 0, s + .05); m.add(l); } target.a = Math.max(-.35, Math.min(.35, (X - W) * .04)); };
    H.set({ w: 0 }); H.update = (dt) => { target.cur += (target.a - target.cur) * Math.min(1, dt * 4); beam.rotation.z = target.cur; pans.forEach(p => p.pan.rotation.z = -target.cur); };
    H.run = (p, upd, done) => { H.set(p); const ok = p.w === X; done?.({ ok, lines: ok ? [`⚖️ Тепе-теңдік! x = ${X} кг`, `Теңдеу: x = ${p.w}`] : [`Тепе-теңдік жоқ: ${p.w < X ? 'сол жақ ауыр, гір қос' : 'оң жақ ауыр, гірді азайт'}`, 'Ереже: тепе-теңдікте екі табақтағы массалар тең'] }); };
    H.view = A.clone().add(new THREE.Vector3(0, 7, 12)); H.focus = A.clone().add(new THREE.Vector3(0, 3.6, 0));
  } else if (type === 'drop') {
    const s = .1; const tower = mk(new THREE.BoxGeometry(1.2, 125 * s, 1.2), ph(0x8a8f99, { metalness: .4 })); tower.position.set(-1.6, 125 * s / 2, 0); grp.add(tower);
    for (let m = 0; m <= 125; m += 25) { const l = AC.textSprite(`${m} м`, { size: 34, scale: .6 }); l.position.set(-3.2, m * s, 0); grp.add(l); const t = mk(new THREE.BoxGeometry(.8, .05, .05), glowM(0xffd36b)); t.position.set(-2.4, m * s, 0); grp.add(t); }
    const ball = mk(new THREE.DodecahedronGeometry(.4, 0), MD.MAT.rock()); grp.add(ball); const arm = mk(new THREE.BoxGeometry(1.6, .12, .3), MD2.GOLD()); grp.add(arm);
    H.set = (p) => { ball.position.set(0, p.h * s + .4, 0); arm.position.set(-.6, p.h * s + .9, 0); }; H.set({ h: 45 });
    let F = null; H.run = (p, upd, done) => { H.set(p); F = { t: 0, h: p.h, upd, done }; };
    H.update = (dt) => { if (!F) return; F.t += dt; const y = F.h - G * F.t * F.t / 2; ball.position.y = Math.max(0, y) * s + .4; ball.rotation.x += dt * 5; F.upd?.({ t: F.t, v: G * F.t });
      if (y <= 0) { const t = Math.sqrt(2 * F.h / G); const d = F.done; const h = F.h; F = null; d?.({ ok: true, lines: [`Түсу уақыты t = √(2h : g) = √(2·${h} : 10) ≈ ${r1(t, 2)} с`, `Жерге тиер кездегі жылдамдық v = g·t ≈ ${r1(G * t)} м/с ≈ ${r1(G * t * 3.6)} км/сағ`, '(ауаның кедергісі ескерілмеді)'] }); } };
    H.view = A.clone().add(new THREE.Vector3(4, 7, 18)); H.focus = A.clone().add(new THREE.Vector3(0, 5, 0));
  } else if (type === 'solution') {
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .02, transmission: 0, transparent: true, opacity: .25, side: THREE.DoubleSide, clearcoat: 1 });
    const bk = mk(new THREE.CylinderGeometry(1.6, 1.5, 4, 48, 1, true), glass); bk.position.y = 2.2; grp.add(bk);
    for (let i = 1; i <= 5; i++) { const t = mk(new THREE.BoxGeometry(.5, .03, .03), glowM(0xffffff, 1)); t.position.set(1.4, .2 + i * .7, .6); grp.add(t); }
    const liq = mk(new THREE.CylinderGeometry(1.5, 1.45, 1, 48), new THREE.MeshPhysicalMaterial({ color: 0x5fc8ff, transparent: true, opacity: .7, roughness: .1 })); liq.position.y = .7; grp.add(liq);
    const salt = new THREE.Group(); grp.add(salt); const spoon = mk(new THREE.SphereGeometry(.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), MD2.GOLD()); spoon.rotation.x = Math.PI; spoon.position.set(2.6, 5, 0); grp.add(spoon);
    H.set = (p) => { const h = p.w / 500 * 3.4; liq.scale.y = Math.max(.05, h); liq.position.y = .2 + h / 2; const om = p.s / (p.s + p.w); liq.material.color.setHSL(.55 - om * .4, .8, .62 - om * .3); }; H.set({ s: 20, w: 180 });
    let F = null; H.run = (p, upd, done) => { H.set(p); F = { t: 0, p, done }; salt.clear(); };
    H.update = (dt) => { if (!F) return; F.t += dt; if (F.t < 1.5 && Math.random() < .5) { const g = mk(new THREE.BoxGeometry(.08, .08, .08), new THREE.MeshStandardMaterial({ color: 0xffffff })); g.position.set(2.2 + Math.random() * .3 - 1.8, 4.5, Math.random() * .4); g.userData.v = 0; salt.add(g); }
      salt.children.forEach(g => { g.userData.v += dt * 8; g.position.y = Math.max(.3, g.position.y - g.userData.v * dt); if (g.position.y < 1) g.scale.multiplyScalar(.96); });
      if (F.t > 2.4) { salt.clear(); const { s, w } = F.p; const om = s / (s + w) * 100; const d = F.done; F = null; d?.({ ok: true, lines: [`Ерітінді массасы: ${s} + ${w} = ${s + w} г`, `Тұздың массалық үлесі ω = ${s} : ${s + w} · 100% ≈ ${r1(om)}%`, 'Химиядағы пайыз — математикадағы пайыздың дәл өзі!'] }); } };
    H.view = A.clone().add(new THREE.Vector3(0, 6.5, 13)); H.focus = A.clone().add(new THREE.Vector3(0, 2.4, 0));
  } else if (type === 'lever') {
    const fulc = mk(new THREE.ConeGeometry(.6, 1.2, 3), MD2.GOLD()); fulc.position.y = .6; grp.add(fulc);
    const beam = new THREE.Group(); beam.position.y = 1.25; grp.add(beam); const bar = mk(new THREE.BoxGeometry(9, .15, .4), ph(0x2a5fb0)); beam.add(bar);
    for (let m = -4; m <= 4; m += .5) { const t = mk(new THREE.BoxGeometry(.03, .2, .42), glowM(0xffffff, 1)); t.position.x = m; beam.add(t); }
    const L = mk(new THREE.BoxGeometry(.8, .8, .8), ph(0xc4302b)); L.position.set(-2, .5, 0); beam.add(L); const ll = AC.textSprite('F₁ = 30 Н', { size: 40, scale: .6 }); ll.position.set(-2, 1.4, 0); beam.add(ll);
    const R = mk(new THREE.BoxGeometry(.7, .7, .7), ph(0x14a3a6)); beam.add(R); let rl = null; let tgt = 0, cur = 0;
    H.set = (p) => { R.position.set(p.l, .45, 0); R.scale.setScalar(.6 + p.F / 60); if (rl) beam.remove(rl); rl = AC.textSprite(`F₂ = ${p.F} Н`, { size: 40, scale: .6 }); rl.position.set(p.l, 1.4, 0); beam.add(rl); tgt = Math.max(-.3, Math.min(.3, (30 * 2 - p.F * p.l) * .006)); };
    H.set({ F: 20, l: 2 }); H.update = (dt) => { cur += (tgt - cur) * Math.min(1, dt * 4); beam.rotation.z = cur; };
    H.run = (p, u, done) => { H.set(p); const ok = Math.abs(30 * 2 - p.F * p.l) < 1e-6; done?.({ ok, lines: [`Сол жақ: F₁·l₁ = 30 · 2 = 60 Н·м`, `Оң жақ: F₂·l₂ = ${p.F} · ${p.l} = ${r1(p.F * p.l)} Н·м`, ok ? '✓ Тепе-теңдік!' : 'Тепе-теңдік жоқ. Мысалы F₂ = 30 Н, l₂ = 2 м немесе F₂ = 20 Н, l₂ = 3 м'] }); };
    H.view = A.clone().add(new THREE.Vector3(0, 5, 11)); H.focus = A.clone().add(new THREE.Vector3(0, 1.6, 0));
  } else if (type === 'density') {
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .02, transparent: true, opacity: .22, side: THREE.DoubleSide });
    const tank = mk(new THREE.BoxGeometry(5, 4, 3), glass); tank.position.y = 2; grp.add(tank);
    const water = mk(new THREE.BoxGeometry(4.9, 1, 2.9), new THREE.MeshPhysicalMaterial({ color: 0x3fa8ff, transparent: true, opacity: .55 })); grp.add(water);
    const cube = mk(new THREE.BoxGeometry(1, 1, 1), ph(0xffc83d, { metalness: .4 })); grp.add(cube);
    const W0 = 2.2; const setW = (lvl) => { water.scale.y = lvl; water.position.y = lvl / 2; };
    H.set = (p) => { const s = Math.cbrt(p.V / 1000) * 1.2; cube.scale.setScalar(s); cube.position.set(0, 4.8, 0); setW(W0); }; H.set({ m: 600, V: 1000 });
    let F = null; H.run = (p, u, done) => { H.set(p); const rho = p.m / p.V; F = { t: 0, rho, p, done, s: Math.cbrt(p.V / 1000) * 1.2 }; };
    H.update = (dt) => { if (!F) return; F.t += dt; const sub = Math.min(1, F.rho); const yEnd = F.rho >= 1 ? F.s / 2 + .02 : W0 + F.s * (.5 - sub) + (W0 * 0); const y = 4.8 + (yEnd - 4.8) * Math.min(1, F.t / 1.5); cube.position.y = y;
      const rise = (F.s ** 3 * sub) / (4.9 * 2.9) * Math.min(1, F.t / 1.5); setW(W0 + rise);
      if (F.t > 1.8) { const d = F.done; const { m, V } = F.p; const r = F.rho; F = null; d?.({ ok: true, lines: [`ρ = m : V = ${m} : ${V} ≈ ${r1(r, 2)} г/см³`, r < 1 ? `ρ < 1 г/см³ → дене қалқиды (${r1(r * 100)}%-ы суға батады)` : r > 1 ? 'ρ > 1 г/см³ → дене батады' : 'ρ = 1 г/см³ → дене су ішінде ілініп тұрады', `Ығыстырылған су көлемі ≈ ${r1(V * Math.min(1, r))} см³`] }); } };
    H.view = A.clone().add(new THREE.Vector3(0, 5, 11)); H.focus = A.clone().add(new THREE.Vector3(0, 2.2, 0));
  } else if (type === 'cake') {
    const plate = mk(new THREE.CylinderGeometry(3, 2.6, .2, 64), ph(0xffffff)); plate.position.y = .6; grp.add(plate);
    const stand = mk(new THREE.CylinderGeometry(.4, 1, .6, 24), MD2.GOLD()); stand.position.y = .3; grp.add(stand);
    let slices = []; let F = null;
    H.set = (p) => { slices.forEach(s => grp.remove(s)); slices = []; const n = p.n; for (let i = 0; i < n; i++) { const s = mk(new THREE.CylinderGeometry(2.6, 2.6, 1.1, 24, 1, false, i * 2 * Math.PI / n + .015, 2 * Math.PI / n - .03), ph(i % 2 ? 0xf4c06a : 0xeab05a, { roughness: .5 })); s.position.y = 1.25; s.userData.a = (i + .5) * 2 * Math.PI / n; grp.add(s); slices.push(s);
      const cr = mk(new THREE.SphereGeometry(.18, 12, 8), ph(0xe5484d)); cr.position.set(Math.sin(s.userData.a) * 1.8, .65, Math.cos(s.userData.a) * 1.8); s.add(cr); } H.k = 0; };
    H.set({ n: 8 }); H.run = (p, u, done) => { if (slices.length !== p.n) H.set(p); F = { t: 0, k: Math.min(p.k, p.n), p, done }; };
    H.update = (dt) => { if (!F) return; F.t += dt; const e = Math.min(1, F.t / 1.2); slices.forEach((s, i) => { const out = i < F.k ? e * 2.2 : 0; s.position.set(Math.sin(s.userData.a) * out, 1.25 + (i < F.k ? Math.sin(e * Math.PI) * .6 : 0), Math.cos(s.userData.a) * out); });
      if (F.t > 1.4) { const { n } = F.p; const k = F.k; const d = F.done; F = null; d?.({ ok: true, lines: [`Берілген бөлік: ${k}/${n}`, `Қалған бөлік: ${n - k}/${n}`, `Пайызбен: ${r1(k / n * 100)}% беріледі`, `Бір бөліктің бұрышы: 360° : ${n} = ${r1(360 / n)}°`] }); } };
    H.view = A.clone().add(new THREE.Vector3(0, 7, 9)); H.focus = A.clone().add(new THREE.Vector3(0, 1.2, 0));
  }
  return H;
}

/** Зертхана ғимараты (Зертхана әлемінің негізгі нысаны) */
export function labHall() {
  const g = new THREE.Group(); const white = ph(0xf4f6fb); const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fe8ff, transparent: true, opacity: .35, roughness: .05, emissive: 0x0a4a6a, emissiveIntensity: .4 });
  const floor = mk(new THREE.CylinderGeometry(12, 12, .4, 64), ph(0x1a2a4a, { metalness: .4 })); floor.position.y = .2; g.add(floor);
  const dome = mk(new THREE.SphereGeometry(12, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass); dome.position.y = .4; dome.scale.y = .7; g.add(dome);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const r = mk(new THREE.TorusGeometry(12, .08, 6, 32, Math.PI / 2), white); r.rotation.y = a; r.scale.y = .7; r.position.y = .4; g.add(r); }
  // зертхана үстелдері мен колбалар
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; const t = mk(new THREE.BoxGeometry(4, 1, 1.6), white); t.position.set(Math.cos(a) * 8, 1, Math.sin(a) * 8); t.rotation.y = -a; g.add(t);
    for (let k = 0; k < 3; k++) { const f = mk(new THREE.LatheGeometry([[0, 0], [.35, 0], [.35, .1], [.12, .6], [.12, .9], [.16, .95]].map(([x, y]) => new THREE.Vector2(x, y)), 24), new THREE.MeshPhysicalMaterial({ color: [0x7fff9f, 0xff7fbf, 0x7fd0ff][k], transparent: true, opacity: .7, emissive: [0x1a6a3a, 0x6a1a3a, 0x1a4a6a][k], emissiveIntensity: .8 })); f.position.set(Math.cos(a) * 8 + Math.cos(a + Math.PI / 2) * (k - 1) * 1.1, 1.5, Math.sin(a) * 8 + Math.sin(a + Math.PI / 2) * (k - 1) * 1.1); g.add(f); } }
  const atom = new THREE.Group(); atom.name = 'spin'; for (let i = 0; i < 3; i++) { const o = mk(new THREE.TorusGeometry(2.4, .05, 8, 64), glowM(0x5fe3ff, 1.6)); o.rotation.set(i * 1.05, i * .6, 0); atom.add(o); } atom.add(mk(new THREE.SphereGeometry(.6, 24, 16), glowM(0xffc83d, 2))); atom.position.y = 6.5; g.add(atom);
  const scr = AC.textSprite(['МАТЕМАТИКАЛЫҚ ЗЕРТХАНА', 'физика · химия · математика'], { size: 48, scale: 1.6, stroke: '#14a3a6' }); scr.position.y = 10; g.add(scr);
  return g;
}
