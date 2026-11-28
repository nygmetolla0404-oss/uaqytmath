// DIGITAL TIME TRAVEL: MATH & HERITAGE — интерфейс: терезелер, уақыт машинасы, HUD, аудиогид, кітаптар, «Адал азамат».
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Engine, MOUNTS, proj, unproj, haversine } from './engine.js';
import { WORLDS, VALUES, SCIENTISTS, PHRASES, ERA_COLORS } from './content.js';
import { GEO } from './geo.js';
import { BookViewer } from './book.js';
import * as VO from './voice.js';
import * as ACC from './accounts.js';
import { SIM_INFO } from './sims.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (v, d = 0) => Number(v).toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: d });
const VAL = Object.fromEntries(VALUES.map(v => [v.id, v]));
const W_BY = Object.fromEntries(WORLDS.map(w => [w.id, w]));
for (const w of WORLDS) w.valueName = VAL[w.value].name;
const PH = (k) => window.PHOTOS?.[k];

// ---------- прогресс ----------
const KEY = 'dtt-progress-v1';
const PAGES_URL = 'https://nygmetolla0404-oss.github.io/uaqytmath/';
let GUEST = ACC.emptyProgress();
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) GUEST = Object.assign(GUEST, s); } catch (e) {}
let P = GUEST;
function bindProgress() { const st = ACC.currentStudent(); if (st) { st.progress = Object.assign(ACC.emptyProgress(), st.progress); P = st.progress; } else P = GUEST; }
bindProgress();
const save = () => { const st = ACC.currentStudent(); if (st && st.progress === P) { st.lastSeen = Date.now(); ACC.persist(); } else { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} } };
function logEv(k, w, extra = {}) { P.log ||= []; P.log.push({ t: Date.now(), k, w, ...extra }); if (P.log.length > 300) P.log.splice(0, P.log.length - 300); }
const solved = (id) => P.solved[id] || [];
const stars = () => Object.values(P.solved).reduce((a, s) => a + s.length, 0);
const medals = () => Object.values(P.adal).filter(Boolean).length;
const worldDone = (id) => solved(id).length === 3 && P.adal[id];

let engine, bookViewer, curWorld = null, tourIdx = -1, tourOn = false, curTask = null, preview = null;

// ======================= ІСКЕ ҚОСУ =======================
function boot() {
  boot.tk = 0;
  const dbg = (m) => { if (/debug/.test(location.search)) { const d = $('#err'); d.hidden = false; d.textContent += m + '\n'; } };
  window.addEventListener('error', (e) => dbg((e.message || e) + ' @' + (e.lineno || '')));
  window.addEventListener('unhandledrejection', (e) => dbg('promise: ' + (e.reason?.stack || e.reason)));
  engine = new Engine($('#gl'), WORLDS, {
    onReady: () => { $('#loader').classList.add('done'); setTimeout(() => { $('#loader').hidden = true; }, /test/.test(location.search) ? 0 : 900); engine.setMount(P.mount); refreshMountBtns(); engine.markDone(new Set(WORLDS.filter(w => worldDone(w.id)).map(w => w.id))); runTest(); },
    onHud, onPlaceClick: openCard, onBlocked, onAction, onWorldPrompt, onWorldPick: (p) => interact(p),
  });
  initUI(); route(); addEventListener('hashchange', route);
  setInterval(() => { $('#starCount').textContent = stars(); $('#medalCount').textContent = medals(); if (curWorld && !document.hidden) { P.time ||= {}; P.time[curWorld.id] = (P.time[curWorld.id] || 0) + 1; if (++boot.tk % 15 === 0) save(); } }, 1000);
  refreshUser();
}

// ======================= МАРШРУТТАР / ТЕРЕЗЕЛЕР =======================
const WINS = ['auth', 'me', 'teacher', 'qr', 'machine', 'worlds', 'scientists', 'library', 'adal', 'vehicles', 'idea', 'author', 'card', 'book', 'dilemma', 'facts'];
function route() {
  const r = (location.hash || '#home').slice(1);
  if (r === 'home' || r === '') { closeWins(); setView('home'); return; }
  if (r === 'map') { closeWins(); setView('map'); return; }
  if (r === 'cabinet') { history.replaceState(null, '', '#' + (document.body.dataset.view || 'home')); openCabinet(); return; }
  if (r === 'lab') { history.replaceState(null, '', '#' + (document.body.dataset.view === 'world' ? 'map' : document.body.dataset.view || 'home')); timeTravel(W_BY.lab); return; }
  if (WINS.includes(r)) openWin(r);
}
function setView(v) {
  if (v !== 'world' && curWorld) exitWorld(true);
  document.body.dataset.view = v; engine.setMode(v); engine.pause(false);
  $$('.mainnav a').forEach(a => a.classList.toggle('on', a.dataset.nav === v));
  if (v === 'map' && !P.visited.map) { P.visited.map = 1; save(); VO.say(PHRASES.mapHelp); }
}
function openWin(id, data) {
  $$('.win').forEach(w => { if (w.dataset.win !== id) w.hidden = true; });
  const w = $(`.win[data-win="${id}"]`); if (!w) return; w.hidden = false; document.body.classList.add('win-open');
  $$('.mainnav a').forEach(a => a.classList.toggle('on', a.dataset.nav === id));
  ({ auth: renderAuth, me: renderMe, teacher: renderTeacher, qr: renderQR, machine: renderMachine, worlds: renderWorlds, scientists: renderScientists, library: renderLibrary, adal: renderAdal, vehicles: renderVehicles, idea: renderIdea, author: renderAuthor, facts: renderFacts }[id])?.(data);
  if (id !== 'book' && id !== 'dilemma') engine.pause(true);
  w.querySelector('.win-body')?.scrollTo(0, 0);
}
function closeWins() {
  $$('.win').forEach(w => w.hidden = true); document.body.classList.remove('win-open'); engine?.pause(false); bookViewer?.hide(); preview?.stop();
  if (curWorld) $$('.mainnav a').forEach(a => a.classList.remove('on'));
}
function closeWin(w) {
  w.hidden = true; if (w.dataset.win === 'book') bookViewer?.hide(); if (w.dataset.win === 'vehicles') preview?.stop();
  if (!$$('.win').some(x => !x.hidden)) { document.body.classList.remove('win-open'); engine.pause(false); }
  const v = document.body.dataset.view; if (location.hash !== '#' + v && !curWorld) history.replaceState(null, '', '#' + (v || 'home'));
  $$('.mainnav a').forEach(a => a.classList.toggle('on', a.dataset.nav === v));
}
function toast(msg, ms = 2800) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, ms); }

function initUI() {
  $$('.win').forEach(w => { w.querySelector('.win-x')?.addEventListener('click', () => closeWin(w)); w.addEventListener('pointerdown', (e) => { if (e.target === w) closeWin(w); }); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { const open = $$('.win').filter(w => !w.hidden).pop(); if (open) closeWin(open); } });
  $('#btnStart').addEventListener('click', () => { VO.say(PHRASES.welcome); location.hash = 'machine'; });
  $('#btnMap').addEventListener('click', () => location.hash = 'map');
  $('#btnIdea').addEventListener('click', () => location.hash = 'idea');
  $('#muteBtn').addEventListener('click', () => { VO.setMuted(!VO.isMuted()); $('#muteBtn').classList.toggle('off', VO.isMuted()); if (VO.isMuted()) VO.stop(); });
  $('#qualBtn').addEventListener('click', () => { const q = engine.quality === 'high' ? 'low' : 'high'; engine.setQuality(q); $('#qualBtn').textContent = q === 'high' ? 'HD' : 'SD'; toast(q === 'high' ? '✨ Жоғары сапа: жарқырау мен көлеңкелер қосулы' : '⚡ Жылдам режим (әлсіз құрылғыларға)'); });
  $('#subSkip').addEventListener('click', () => { if (tourOn) nextStep(); else VO.stop(); });
  $$('[data-mount]').forEach(b => b.addEventListener('click', () => chooseMount(b.dataset.mount)));
  $('#orbitBtn').addEventListener('click', () => { engine.setOrbit(!engine.orbit); $('#orbitBtn').classList.toggle('on', engine.orbit); });
  // әлем HUD
  $('#wTour').addEventListener('click', () => tourOn ? stopTour() : startTour());
  $('#wTools').addEventListener('click', () => { engine.showAllTools(); toast('📐 Барлық өлшеу құралдары көрсетілді'); });
  $('#wFacts').addEventListener('click', () => openWin('facts', curWorld));
  $('#wExit').addEventListener('click', () => backToPresent());
  $('#tPrev').addEventListener('click', () => { if (tourIdx > 0) playStep(tourIdx - 1); });
  $('#tNext').addEventListener('click', () => nextStep());
  $('#tStop').addEventListener('click', () => stopTour());
  $('#promptBtn').addEventListener('click', () => onAction());
  $('#simClose').addEventListener('click', closeSim);
  $('#userChip').addEventListener('click', openCabinet);
  $('#btnQR').addEventListener('click', () => openWin('qr'));
  $('#statWorlds').textContent = WORLDS.length; $('#statBooks').textContent = WORLDS.length * 3; $('#statSims').textContent = Object.keys(SIM_INFO).length;
  // кітап
  $('#bkCheck').addEventListener('click', checkAnswer); $('#bkAns').addEventListener('keydown', (e) => { if (e.key === 'Enter') checkAnswer(); });
  $('#bkHint').addEventListener('click', () => { if (curTask) { $('#bkFb').className = 'fb hint'; $('#bkFb').innerHTML = '💡 ' + esc(curTask.t.h); $('#bkFb').hidden = false; } });
  $('#bkListen').addEventListener('click', () => curTask && VO.say(curTask.t.t));
  bookViewer = new BookViewer($('#bookCanvas'));
  addEventListener('resize', () => bookViewer?.resize());
  $('#vYear').textContent = '2026';
}

// ======================= HUD (карта) =======================
const dirName = (b) => ['С', 'СШ', 'Ш', 'ОШ', 'О', 'ОБ', 'Б', 'СБ'][Math.round(b / 45) % 8];
function onHud(s) {
  $('#hSpeed').textContent = nf(s.speed); $('#hAlt').textContent = nf(s.alt); $('#hKm').textContent = nf(s.km, 1);
  const hh = Math.floor(s.hours), mm = Math.round((s.hours - hh) * 60); $('#hTime').textContent = `${hh} сағ ${String(mm).padStart(2, '0')} мин`;
  $('#hHead').textContent = `${Math.round(s.head)}° ${dirName(s.head)}`; $('#hCoord').textContent = `${nf(s.lat, 2)}° с.е. · ${nf(s.lon, 2)}° ш.б.`;
  const n = s.nearest; $('#hNear').innerHTML = `<b>${esc(n.w.short)}</b> · ${nf(n.d)} км · ${Math.round(n.bearing)}° ${dirName(n.bearing)}`;
  if (s.speed > 0.5) $('#hEta').textContent = `≈ ${nf(n.d / s.speed, 1)} сағ (t = s : v)`; else $('#hEta').textContent = 't = s : v';
  const near = n.d < 60; $('#prompt').hidden = !near; if (near) { $('#promptTxt').innerHTML = `⧗ <b>${esc(n.w.short)}</b> уақыт порталы · <kbd>E</kbd>`; engine._nearW = n.w; } else engine._nearW = null;
  drawMinimap(s);
}
function drawMinimap(s) {
  const cv = $('#minimap'); if (!cv) return; const g = cv.getContext('2d'); const W = cv.width, H = cv.height;
  const X = (lon) => (lon - 46) / 42 * W, Y = (lat) => (55.7 - lat) / 15.4 * H;
  if (!drawMinimap.bg) { const c = document.createElement('canvas'); c.width = W; c.height = H; const b = c.getContext('2d'); b.fillStyle = 'rgba(255,200,60,.16)'; b.strokeStyle = '#ffd36b'; b.lineWidth = 1.5; b.beginPath(); GEO.border.forEach(([lo, la], i) => i ? b.lineTo(X(lo), Y(la)) : b.moveTo(X(lo), Y(la))); b.closePath(); b.fill(); b.stroke(); drawMinimap.bg = c; }
  g.clearRect(0, 0, W, H); g.drawImage(drawMinimap.bg, 0, 0);
  for (const w of WORLDS) { g.fillStyle = worldDone(w.id) ? '#3fe08a' : (ERA_COLORS[w.era] || '#fff'); g.beginPath(); g.arc(X(w.lon), Y(w.lat), 3.2, 0, 7); g.fill(); }
  const x = X(s.lon), y = Y(s.lat); const a = s.head * Math.PI / 180; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#5fe3ff'; g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(-5, 5); g.closePath(); g.fill(); g.restore();
}
function onBlocked(kind) { if (Date.now() - (onBlocked.t || 0) < 3000) return; onBlocked.t = Date.now(); toast(kind === 'lake' ? '🌊 Жер үсті көлігі суда жүре алмайды — бүркітке не дронға ауыс!' : '🛑 Мемлекеттік шекара. Әуе көлігімен ұшып көр!'); }
function chooseMount(m) { P.mount = m; save(); engine.setMount(m); refreshMountBtns(); VO.say(PHRASES['mount_' + m]); }
function refreshMountBtns() { $$('[data-mount]').forEach(b => b.classList.toggle('on', b.dataset.mount === P.mount)); $('#flyKeys').hidden = !MOUNTS[P.mount].fly; }

function onAction() {
  if (document.body.classList.contains('win-open') || !$('#warp').hidden) return;
  if (curWorld) { if (engine.prompt) interact(engine.prompt); return; }
  if (document.body.dataset.view === 'map' && engine._nearW) timeTravel(engine._nearW);
}

// ======================= ПОРТАЛ КАРТОЧКАСЫ =======================
function openCard(w) {
  const el = $('.win[data-win="card"] .win-body'); const ph = PH(w.photo);
  el.innerHTML = `<div class="card-head" style="--ec:${ERA_COLORS[w.era]}">
    ${ph ? `<img src="${esc(ph.src)}" alt="${esc(w.name)}" loading="lazy">` : `<div class="noimg">⧗</div>`}
    <div><span class="era-chip">${esc(w.era)} · ${esc(w.year)}</span><h3>${esc(w.name)}</h3><p>${esc(w.info)}</p>
    <div class="chips">${w.subjects.map(s => `<span>${esc(s)}</span>`).join('')}<span class="val">${VAL[w.value].icon} ${esc(VAL[w.value].name)}</span></div></div></div>
    <details open><summary>Математикалық паспорт</summary><table class="facts">${w.facts.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table><p class="formula">${esc(w.math.formula)}</p></details>
    <div class="card-acts"><button class="btn gold" data-go="travel">⧗ Уақыт машинасымен бару</button><button class="btn ghost" data-go="fly">✈ Картада ұшып бару</button></div>`;
  el.querySelector('[data-go="travel"]').onclick = () => timeTravel(w);
  el.querySelector('[data-go="fly"]').onclick = () => { engine.teleportTo(w); location.hash = 'map'; closeWins(); setView('map'); toast(`📍 ${w.short} жанындасың. Порталға жақында да, E пернесін бас`); };
  openWin('card');
}

// ======================= УАҚЫТ МАШИНАСЫ =======================
function renderMachine() {
  const el = $('#machineList'); const min = -3500, max = 2050;
  const pos = (y) => ((y - min) / (max - min) * 100).toFixed(2);
  $('#tlTrack').innerHTML = `<div class="tl-line"></div>` + WORLDS.map(w => `<button class="tl-dot ${worldDone(w.id) ? 'done' : ''}" style="left:${pos(w.yearN)}%;--ec:${ERA_COLORS[w.era]}" data-w="${w.id}" title="${esc(w.short)} · ${esc(w.year)}"></button>`).join('') + `<div class="tl-now" style="left:${pos(2026)}%"><span>2026</span></div>`;
  $$('#tlTrack .tl-dot').forEach(b => b.onclick = () => pickEra(W_BY[b.dataset.w]));
  el.innerHTML = WORLDS.map((w, i) => { const ph = PH(w.photo); const n = solved(w.id).length; return `<article class="era-card ${worldDone(w.id) ? 'done' : ''}" style="--ec:${ERA_COLORS[w.era]}" data-w="${w.id}">
    <div class="ec-img">${ph ? `<img src="${esc(ph.src)}" alt="" loading="lazy">` : `<div class="noimg">2050</div>`}<span class="ec-year">${esc(w.year)}</span></div>
    <div class="ec-body"><small>${String(i + 1).padStart(2, '0')} · ${esc(w.era)}</small><h4>${esc(w.short)}</h4><p>${esc(w.math.shape)}</p>${w.sims ? `<p class="ec-sim">🧪 ${w.sims.map(k => SIM_INFO[k].t).join(', ')}</p>` : ''}
    <div class="ec-prog"><span>${'★'.repeat(n)}${'☆'.repeat(3 - n)}</span><span>${P.adal[w.id] ? '🏅' : '○'}</span></div></div></article>`; }).join('');
  $$('#machineList .era-card').forEach(c => c.onclick = () => pickEra(W_BY[c.dataset.w]));
  pickEra(W_BY[machineSel] || WORLDS[4], true);
}
let machineSel = 'turkistan';
function pickEra(w, quiet) {
  machineSel = w.id; $$('#machineList .era-card').forEach(c => c.classList.toggle('sel', c.dataset.w === w.id)); $$('#tlTrack .tl-dot').forEach(c => c.classList.toggle('sel', c.dataset.w === w.id));
  const d = 2026 - w.yearN; const yLab = w.yearN < 0 ? `б.з.д. ${-w.yearN}` : String(w.yearN);
  $('#mSel').innerHTML = `<div class="m-dial" style="--ec:${ERA_COLORS[w.era]}"><span>${esc(yLab)}</span><small>${esc(w.era)}</small></div>
    <div class="m-info"><h3>${esc(w.name)}</h3><p class="m-math">Уақыт айырмасы: <b>Δt = 2026 − (${w.yearN}) = ${nf(d)}</b> жыл${d < 0 ? ' (болашаққа!)' : ''}${w.yearN < 0 ? '<br><i>Ескерту: тарихта «0 жыл» болмаған, сондықтан нақты айырма бір жылға аз.</i>' : ''}</p>
    <p>${esc(w.info)}</p><button class="btn gold big" id="mGo">⧗ Саяхатты бастау</button></div>`;
  $('#mGo').onclick = () => timeTravel(w);
}
function timeTravel(w) {
  closeWins(); VO.stop(); VO.sfx('warp'); VO.say(PHRASES.timeTravel, null, { silentSub: true });
  const ov = $('#warp'); ov.hidden = false; const yEl = $('#warpYear'); const cv = $('#warpCv'); const g = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
  $('#warpName').textContent = w.name; const from = 2026, to = w.yearN; const T0 = performance.now(), DUR = 2800;
  const stars = Array.from({ length: 420 }, () => ({ a: Math.random() * 6.283, r: Math.random() * 40 + 2, s: Math.random() * 2 + .5, c: Math.random() < .3 ? '#ffd36b' : '#7ff6ff' }));
  const loop = (now) => {
    const t = Math.min(1, (now - T0) / DUR); const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; const y = Math.round(from + (to - from) * e);
    yEl.textContent = y < 0 ? `б.з.д. ${-y}` : y; const cx = cv.width / 2, cy = cv.height / 2;
    g.fillStyle = 'rgba(4,8,26,.28)'; g.fillRect(0, 0, cv.width, cv.height);
    for (const s of stars) { s.r *= 1 + .045 * s.s * (1 + Math.sin(t * Math.PI) * 2); if (s.r > Math.max(cx, cy) * 1.5) s.r = 2 + Math.random() * 10; const x1 = cx + Math.cos(s.a) * s.r, y1 = cy + Math.sin(s.a) * s.r, x0 = cx + Math.cos(s.a) * s.r * .86, y0 = cy + Math.sin(s.a) * s.r * .86; g.strokeStyle = s.c; g.lineWidth = s.s; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    g.strokeStyle = 'rgba(255,211,107,.5)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const r = ((now / 6 + i * 90) % 540); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
    if (t < 1) requestAnimationFrame(loop); else { enterWorld(w); setTimeout(() => { ov.classList.add('fade'); setTimeout(() => { ov.hidden = true; ov.classList.remove('fade'); }, 600); }, 200); }
  };
  requestAnimationFrame(loop);
}

// ======================= ӘЛЕМ =======================
function enterWorld(w) {
  curWorld = w; history.replaceState(null, '', '#map'); document.body.dataset.view = 'world'; P.visited ||= {}; P.visited[w.id] = Date.now(); logEv('visit', w.id); save();
  engine.enterWorld(w, { solved: solved(w.id), adal: !!P.adal[w.id] }); engine.pause(false);
  $('#wTitle').textContent = w.name; $('#wYear').textContent = `${w.era} · ${w.year}`; $('#wHud').style.setProperty('--ec', ERA_COLORS[w.era]); renderWorldStars();
  $('#vYear').textContent = w.yearN < 0 ? `б.з.д. ${-w.yearN}` : w.yearN;
  $$('.mainnav a').forEach(a => a.classList.remove('on'));
  setTimeout(() => startTour(), 900);
}
function renderWorldStars() { const n = solved(curWorld.id); $('#wStars').innerHTML = [0, 1, 2].map(i => `<span class="${n.includes(i) ? 'on' : ''}">★</span>`).join('') + `<span class="medal ${P.adal[curWorld.id] ? 'on' : ''}">🏅</span>`; }
function exitWorld(silent) { closeSim(); stopTour(true); curWorld = null; engine.leaveWorld(); $('#vYear').textContent = '2026'; $('#tourBar').hidden = true; $('#wPrompt').hidden = true; engine.markDone(new Set(WORLDS.filter(w => worldDone(w.id)).map(w => w.id))); if (!silent) VO.say(PHRASES.back); }
function backToPresent() { const w = curWorld; exitWorld(); document.body.dataset.view = 'map'; engine.setMode('map'); if (w) engine.teleportTo(w); location.hash = 'map'; }
function onWorldPrompt(pr) {
  const el = $('#wPrompt'); if (!pr || tourOn || simH) { el.hidden = true; return; } el.hidden = false;
  const t = pr.type === 'book' ? `📖 ${pr.i + 1}-формула кітабы: «${esc(curWorld.tasks[pr.i].n)}»` : pr.type === 'tour' ? '🤖 Аудиогид САНА' : pr.type === 'sim' ? '🧪 3D симулятор: ' + esc(curWorld.sims.map(k => SIM_INFO[k].t).join(', ')) : pr.type === 'adal' ? '🏅 «Адал азамат» таңдауы' : '⧗ Уақыт машинасы · 2026 жылға қайту';
  $('#wPromptTxt').innerHTML = `${t} · <kbd>E</kbd>`; $('#wPromptBtn').onclick = () => interact(pr);
}
function interact(pr) {
  if (!curWorld || !pr) return;
  if (pr.type === 'book') openBook(pr.i); else if (pr.type === 'sim') openSim(); else if (pr.type === 'tour') startTour(); else if (pr.type === 'adal') openDilemma(); else if (pr.type === 'exit') backToPresent();
}
// ---------- аудиогид ----------
function startTour() { if (!curWorld) return; if (simH) closeSim(); tourOn = true; $('#tourBar').hidden = false; $('#wPrompt').hidden = true; $('#wTour').classList.add('on'); $('#wTour').innerHTML = '■ Гидті тоқтату'; renderTourChips(); playStep(0); }
function renderTourChips() { const ic = { intro: '🏛', ruler: '📏', protractor: '📐', dim: '↔', compass: '🧭', holo: '◈', formula: 'ƒ', timeline: '⏳', photo: '🖼' }; const nm = { intro: 'Танысу', ruler: 'Сызғыш', protractor: 'Транспортир', dim: 'Өлшем', compass: 'Циркуль', holo: 'Голограмма', formula: 'Формула', timeline: 'Уақыт сызығы', photo: 'Фото' };
  $('#tourChips').innerHTML = curWorld.tour.map((s, i) => `<button data-i="${i}" title="${nm[s.tool]}">${ic[s.tool] || '•'} <span>${nm[s.tool]}</span></button>`).join(''); $$('#tourChips button').forEach(b => b.onclick = () => playStep(+b.dataset.i)); }
function playStep(i) {
  const steps = curWorld.tour; if (i >= steps.length) { stopTour(); toast('🤖 Аудиогид аяқталды. Енді қақпалардағы 3D кітаптарды ашып, есептерді шеш!', 4200); return; }
  tourIdx = i; const s = steps[i]; engine.showTool(s.tool); engine.talking = true;
  $$('#tourChips button').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('seen', k < i); });
  $('#tourStep').textContent = `${i + 1} / ${steps.length}`;
  VO.say(s.t, () => { if (tourOn && tourIdx === i) setTimeout(() => tourOn && tourIdx === i && playStep(i + 1), 500); });
}
function nextStep() { if (tourOn) playStep(tourIdx + 1); }
function stopTour(silent) { tourOn = false; tourIdx = -1; engine.endTour?.(); engine.talking = false; $('#tourBar').hidden = true; $('#wTour').classList.remove('on'); $('#wTour').innerHTML = '▶ Аудиогид'; if (!silent) VO.stop(); if (engine.prompt) onWorldPrompt(engine.prompt); }

// ---------- 3D симулятор ----------
let simH = null, simType = null;
function openSim(type) {
  const w = curWorld; if (!w?.sims?.length) return; stopTour(true); type = type || (simType && w.sims.includes(simType) ? simType : w.sims[0]); simType = type;
  const I = SIM_INFO[type]; const el = $('#simPanel'); el.hidden = false; $('#wPrompt').hidden = true;
  $('#simTabs').innerHTML = w.sims.length > 1 ? w.sims.map(k => `<button class="${k === type ? 'on' : ''}" data-k="${k}">${SIM_INFO[k].ic} ${esc(SIM_INFO[k].t)}</button>`).join('') : '';
  $$('#simTabs button').forEach(b => b.onclick = () => openSim(b.dataset.k));
  $('#simTitle').textContent = `${I.ic} ${I.t}`; $('#simGoal').textContent = I.goal; $('#simOut').innerHTML = ''; $('#simLive').textContent = '';
  $('#simParams').innerHTML = I.params.map(p => `<label class="sp"><span>${esc(p.l)}: <b id="sv_${p.id}">${String(p.v).replace('.', ',')}</b> ${esc(p.u)}</span><input type="range" id="si_${p.id}" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.v}"></label>`).join('');
  $('#simRun').textContent = '▶ ' + I.btn;
  simH = engine.simStart(type);
  const vals = () => Object.fromEntries(I.params.map(p => [p.id, +$('#si_' + p.id).value]));
  I.params.forEach(p => $('#si_' + p.id).addEventListener('input', () => { $('#sv_' + p.id).textContent = String($('#si_' + p.id).value).replace('.', ','); simH?.set?.(vals()); }));
  simH?.set?.(vals());
  $('#simRun').onclick = () => {
    VO.sfx('click'); $('#simOut').innerHTML = '<i>⏳ Тәжірибе жүріп жатыр…</i>';
    simH?.run(vals(), (u) => { $('#simLive').textContent = u.t != null ? `t = ${nf(u.t, 1)}${type === 'race' ? ' мин' : ' с'}` + (u.v != null ? ` · v = ${nf(u.v, 1)} м/с` : '') + (u.x != null ? ` · x = ${nf(u.x, 1)} м · y = ${nf(u.y, 1)} м` : '') : ''; },
      (r) => { $('#simOut').innerHTML = `<div class="fb ${r.ok ? 'ok' : 'hint'}">${r.lines.map(l => esc(l)).join('<br>')}</div>`; if (r.ok) { VO.sfx('ok'); P.sims = P.sims || {}; P.sims[w.id + ':' + type] = 1; logEv('sim', w.id, { s: type }); save(); } });
  };
}
function closeSim() { const el = $('#simPanel'); if (el) el.hidden = true; engine?.simEnd?.(); simH = null; if (curWorld && engine.prompt) onWorldPrompt(engine.prompt); }

// ---------- 3D формула кітабы ----------
function openBook(i, w = curWorld) {
   const t = w.tasks[i]; curTask = { w, i, t }; const done = solved(w.id).includes(i);
  $('#bkTitle').textContent = `${i + 1}-кітап · ${t.n}`; $('#bkMeta').innerHTML = `<span>${esc(t.s)}</span><span>${t.g}-сынып</span><span class="f">${esc(t.f)}</span>`;
  $('#bkTask').textContent = t.t; $('#bkUnit').textContent = t.u || ''; $('#bkAns').value = ''; $('#bkFb').hidden = true;
  $('#bkForm').hidden = done; if (done) showSolution(true);
  openWin('book');
  bookViewer.show({ n: t.n, f: t.f, pop: t.pop, e: '' }, { place: w.name, subject: t.s, grade: t.g, task: t.t, hint: t.h, solution: done ? t.e : '', answer: done ? `${fmt(t.a)} ${t.u}` : '', no: `${w.short} · ${i + 1}-кітап`, cover: [0x16306e, 0x7a1e2c, 0x0f5f4c][i] });
  setTimeout(() => $('#bkAns').focus(), 300);
}
const fmt = (a) => String(a).replace('.', ',');
function checkAnswer() {
  if (!curTask) return; const raw = $('#bkAns').value.trim().replace(/\s/g, '').replace(',', '.'); if (!raw) return;
  const v = parseFloat(raw); const { w, i, t } = curTask; const ok = isFinite(v) && Math.abs(v - t.a) <= (t.tol || 0) + 1e-9;
  if (ok) {
    VO.sfx('ok'); const s = new Set(solved(w.id)); s.add(i); P.solved[w.id] = [...s].sort(); logEv('task', w.id, { i, ok: 1 }); save(); renderWorldStars(); engine.openGate(i); showSolution();
    bookViewer.show({ n: t.n, f: t.f, pop: t.pop, e: '' }, { place: w.name, subject: t.s, grade: t.g, task: t.t, solution: t.e, answer: `${fmt(t.a)} ${t.u}`, no: `${w.short} · ${i + 1}-кітап`, cover: [0x16306e, 0x7a1e2c, 0x0f5f4c][i] });
    VO.say(PHRASES.correct); checkWorldDone();
  } else { P.tries ||= {}; P.tries[w.id + ':' + i] = (P.tries[w.id + ':' + i] || 0) + 1; logEv('task', w.id, { i, ok: 0, a: raw }); save(); VO.sfx('bad'); $('#bkFb').className = 'fb bad'; $('#bkFb').innerHTML = `✗ Әзірге дұрыс емес. 💡 Кеңес: ${esc(t.h)}`; $('#bkFb').hidden = false; VO.say(PHRASES.wrong, null, { silentSub: true }); }
}
function showSolution(quiet) { const t = curTask.t; $('#bkForm').hidden = true; const f = $('#bkFb'); f.className = 'fb ok'; f.innerHTML = `✓ <b>Дұрыс!</b> Жауабы: <b>${esc(fmt(t.a))} ${esc(t.u)}</b><br><span class="sol">${esc(t.e)}</span><br><small>Кітап «3D кітапханаға» қосылды 📚</small>`; f.hidden = false; }
function checkWorldDone() { const w = curWorld; if (w && worldDone(w.id)) { setTimeout(() => { VO.say(PHRASES.worldDone); toast(`🏆 «${w.short}» дәуірі толық ашылды!`, 4000); }, 2600); } }

// ---------- «Адал азамат» дилеммасы ----------
function openDilemma(w = curWorld) {
  const v = VAL[w.value]; const A = w.adal; const el = $('.win[data-win="dilemma"] .win-body');
  el.innerHTML = `<div class="dl-head" style="--vc:${v.c}"><span class="dl-ic">${v.icon}</span><div><small>«Адал азамат» құндылығы</small><h3>${esc(v.name)}</h3></div></div>
    <p class="dl-q">${esc(A.q)}</p><div class="dl-opts">${A.opts.map((o, k) => `<button class="dl-opt" data-k="${k}"><b>${'АӘБ'[k]}</b> ${esc(o)}</button>`).join('')}</div><div class="fb" id="dlFb" hidden></div>
    <button class="btn ghost" id="dlListen">🔊 Тыңдау</button>`;
  $('#dlListen').onclick = () => VO.say(A.q);
  $$('.dl-opt', el).forEach(b => b.onclick = () => {
    const k = +b.dataset.k; const f = $('#dlFb'); $$('.dl-opt', el).forEach(x => x.classList.remove('ok', 'bad'));
    if (k === A.right) { b.classList.add('ok'); f.className = 'fb ok'; f.innerHTML = `🏅 <b>Медаль алдың!</b> ${esc(A.why)}`; P.adal[w.id] = true; logEv('adal', w.id, { ok: 1 }); save(); VO.sfx('coin'); VO.say(PHRASES.adalRight); if (curWorld) { engine.setAdalDone(); renderWorldStars(); checkWorldDone(); } }
    else { logEv('adal', w.id, { ok: 0 }); save(); b.classList.add('bad'); f.className = 'fb bad'; f.innerHTML = `Ойланып көр: бұл таңдаудың салдары қандай болмақ? Адал азамат басқаша шешім қабылдар еді.`; VO.sfx('bad'); VO.say(PHRASES.adalWrong, null, { silentSub: true }); }
    f.hidden = false;
  });
  openWin('dilemma');
}
function renderFacts(w) {
  w = w || curWorld; if (!w) return; const el = $('.win[data-win="facts"] .win-body'); const ph = PH(w.photo);
  el.innerHTML = `<h3>${esc(w.name)}</h3><p class="lead">${esc(w.info)}</p>${ph ? `<figure><img src="${esc(ph.src)}" alt="${esc(w.name)}"><figcaption>${esc(w.photoCap || '')} · Фото: ${esc(ph.author)}, ${esc(ph.license)}, Wikimedia Commons</figcaption></figure>` : ''}
    <details open><summary>📊 Математикалық паспорт</summary><table class="facts">${w.facts.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table><p class="formula">${esc(w.math.formula)}</p></details>
    <details><summary>🤖 Аудиогид мәтіні (${w.tour.length} қадам)</summary><ol class="tour-text">${w.tour.map(s => `<li>${esc(s.t)}</li>`).join('')}</ol></details>
    <details><summary>📚 Есептер</summary><ol class="tour-text">${w.tasks.map((t, i) => `<li><b>${esc(t.n)}</b> (${esc(t.s)}, ${t.g}-сынып): ${esc(t.t)} ${solved(w.id).includes(i) ? `<br><i>✓ ${esc(t.e)}</i>` : ''}</li>`).join('')}</ol></details>
    <details><summary>🔗 Пәнаралық байланыс</summary><p>${w.subjects.map(s => `<span class="chip">${esc(s)}</span>`).join(' ')}</p></details>`;
}

// ======================= ТЕРЕЗЕЛЕР =======================
function renderWorlds() {
  const el = $('#worldGrid'); const total = WORLDS.length * 3;
  $('#worldSum').innerHTML = `<div><b>${stars()}</b> / ${total} ★ жұлдыз</div><div><b>${medals()}</b> / ${WORLDS.length} 🏅 медаль</div><div><b>${WORLDS.filter(w => worldDone(w.id)).length}</b> / ${WORLDS.length} дәуір толық ашылды</div>`;
  el.innerHTML = WORLDS.map(w => { const ph = PH(w.photo); const n = solved(w.id).length; return `<details class="wcard" style="--ec:${ERA_COLORS[w.era]}"><summary>${ph ? `<img src="${esc(ph.src)}" alt="" loading="lazy">` : '<div class="noimg sm">⧗</div>'}<div><small>${esc(w.year)}</small><b>${esc(w.short)}</b><span>${'★'.repeat(n)}${'☆'.repeat(3 - n)} ${P.adal[w.id] ? '🏅' : ''}</span></div></summary>
    <div class="wc-body"><p>${esc(w.info)}</p><p class="formula">${esc(w.math.formula)}</p><p class="chips">${w.subjects.map(s => `<span>${esc(s)}</span>`).join('')}</p><div class="card-acts"><button class="btn gold" data-t="${w.id}">⧗ Порталға кіру</button><button class="btn ghost" data-a="${w.id}">🏅 «Адал азамат»</button></div></div></details>`; }).join('');
  $$('[data-t]', el).forEach(b => b.onclick = () => timeTravel(W_BY[b.dataset.t])); $$('[data-a]', el).forEach(b => b.onclick = () => openDilemma(W_BY[b.dataset.a]));
}
function renderScientists() {
  $('#sciList').innerHTML = SCIENTISTS.map(s => { const ph = s.photo && PH(s.photo); const w = W_BY[s.world]; return `<article class="sci-card"><div class="sci-img">${ph ? `<img src="${esc(ph.src)}" alt="${esc(s.name)}" loading="lazy">` : `<div class="noimg">${esc(s.name.split(' ').map(x => x[0]).join('').slice(0, 2))}</div>`}</div>
    <div class="sci-body"><small>${esc(s.years)}</small><h3>${esc(s.name)}</h3><p class="role">${esc(s.role)}</p>
    <details><summary>Өмірі мен еңбегі</summary><ul>${s.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul></details><p class="sci-math">📐 Математикамен байланысы: <b>${esc(s.math)}</b></p>
    <button class="btn gold" data-w="${w.id}">⧗ «${esc(w.short)}» порталы</button></div></article>`; }).join('');
  $$('#sciList [data-w]').forEach(b => b.onclick = () => timeTravel(W_BY[b.dataset.w]));
}
function renderLibrary() {
  const items = []; for (const w of WORLDS) w.tasks.forEach((t, i) => items.push({ w, t, i, got: solved(w.id).includes(i) }));
  const got = items.filter(x => x.got).length;
  $('#libSum').innerHTML = `Жиналған 3D формула кітаптары: <b>${got}</b> / ${items.length}. Кітапты ашу үшін тарихи әлемдегі қақпаның алдындағы жарқыраған кітапқа жақында.`;
  $('#libGrid').innerHTML = items.map(x => `<button class="lib-book ${x.got ? 'got' : ''}" style="--bc:${['#16306e', '#7a1e2c', '#0f5f4c'][x.i]}" data-w="${x.w.id}" data-i="${x.i}"><span class="lb-f">${esc(x.t.f)}</span><b>${esc(x.t.n)}</b><small>${esc(x.w.short)}</small>${x.got ? '<em>✓</em>' : '<em>🔒</em>'}</button>`).join('');
  $$('#libGrid .lib-book').forEach(b => b.onclick = () => { const w = W_BY[b.dataset.w], i = +b.dataset.i; if (!b.classList.contains('got')) { toast(`🔒 Бұл кітап «${w.short}» әлемінде. Уақыт машинасымен барып, есепті шеш!`); return; } openBook(i, w); });
}
function renderAdal() {
  $('#adalGrid').innerHTML = VALUES.map(v => { const ws = WORLDS.filter(w => w.value === v.id); const n = ws.filter(w => P.adal[w.id]).length; return `<details class="val-card" style="--vc:${v.c}"><summary><span class="vi">${v.icon}</span><div><b>${esc(v.name)}</b><small>${n} / ${ws.length} медаль</small></div></summary>
    <div class="vc-body"><p>${esc(v.d)}</p><ul>${ws.map(w => `<li><button class="link" data-d="${w.id}">${P.adal[w.id] ? '🏅' : '○'} ${esc(w.short)}: ${esc(w.adal.q.slice(0, 80))}…</button></li>`).join('')}</ul></div></details>`; }).join('');
  $$('#adalGrid [data-d]').forEach(b => b.onclick = () => openDilemma(W_BY[b.dataset.d]));
}

// ---------- көлік таңдау (3D алдын ала көру) ----------
class Preview {
  constructor(cv) { this.cv = cv; this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.outputColorSpace = THREE.SRGBColorSpace; this.r.toneMapping = THREE.ACESFilmicToneMapping;
    this.s = new THREE.Scene(); this.s.environment = new THREE.PMREMGenerator(this.r).fromScene(new RoomEnvironment(), .04).texture; this.s.add(new THREE.HemisphereLight(0xffffff, 0x334466, 1)); const d = new THREE.DirectionalLight(0xfff0d8, 2.4); d.position.set(3, 6, 4); this.s.add(d);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.9, .12, 64), new THREE.MeshPhysicalMaterial({ color: 0x14203f, metalness: .6, roughness: .2, clearcoat: 1 })); disc.position.y = -.06; this.s.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.85, .025, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffd36b })); ring.rotation.x = Math.PI / 2; this.s.add(ring);
    this.cam = new THREE.PerspectiveCamera(35, 1, .1, 50); this.cam.position.set(2.6, 1.9, 3.4); this.ctl = new OrbitControls(this.cam, cv); this.ctl.target.set(0, .7, 0); this.ctl.enablePan = false; this.ctl.autoRotate = true; this.ctl.autoRotateSpeed = 2.2; this.clock = new THREE.Clock(); }
  show(kind) { if (this.m) this.s.remove(this.m.g); this.m = engine.buildMount(kind); this.m.g.scale.setScalar(kind === 'car' ? 1.6 : kind === 'robot' ? 1.3 : 1.5); this.m.g.position.y = MOUNTS[kind].fly ? .5 : 0; this.s.add(this.m.g); this.kind = kind; this.resize(); this.r.setAnimationLoop(() => this.frame()); }
  resize() { const w = this.cv.clientWidth || 400, h = this.cv.clientHeight || 300; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  frame() { const dt = this.clock.getDelta(), t = this.clock.elapsedTime; const mx = this.m?.g.userData.mixer; if (mx) { mx.update(dt); } this.m?.update(dt, t, this.kind === 'car' ? 40 : 30, 0, .9); this.ctl.update(); this.r.render(this.s, this.cam); }
  stop() { this.r.setAnimationLoop(null); }
}
const MOUNT_INFO = {
  horse: { ic: '🐎', t: 'Тұлпар', d: 'Ұлы даланың қанатты аты. Жер үстімен шабады.', m: 'v = 45 км/сағ, Shift — 65 км/сағ' },
  robot: { ic: '🤖', t: 'Робот-саяхатшы', d: 'Сен — математикалық робот! Кеудеңдегі экранда Σ белгісі.', m: 'v = 25 км/сағ, Shift — 40 км/сағ' },
  car: { ic: '🚙', t: 'Электрокар', d: 'Экологиялық таза көлік, алтын ою-өрнегі бар.', m: 'v = 90 км/сағ, Shift — 130 км/сағ' },
  eagle: { ic: '🦅', t: 'Бүркіт', d: 'Аспан патшасы. Space — жоғары, C — төмен.', m: 'v = 110 км/сағ, Shift — 160 км/сағ' },
  drone: { ic: '🛸', t: 'Дрон', d: 'Төрт ротор, жарықдиодты шамдар, камера.', m: 'v = 70 км/сағ, Shift — 100 км/сағ' },
};
function renderVehicles() {
  $('#vehList').innerHTML = Object.entries(MOUNT_INFO).map(([k, v]) => `<button class="veh ${P.mount === k ? 'on' : ''}" data-k="${k}"><span class="vic">${v.ic}</span><b>${v.t}</b><small>${v.d}</small><em>${v.m}</em></button>`).join('');
  preview ||= new Preview($('#vehCanvas')); preview.show(P.mount); $('#vehCalc').innerHTML = vehCalc(P.mount);
  $$('#vehList .veh').forEach(b => b.onclick = () => { $$('#vehList .veh').forEach(x => x.classList.toggle('on', x === b)); preview.show(b.dataset.k); $('#vehCalc').innerHTML = vehCalc(b.dataset.k); chooseMount(b.dataset.k); });
}
function vehCalc(k) { const v = MOUNTS[k].v; const d = Math.round(haversine(71.45, 51.17, 68.27, 43.3)); return `📐 <b>Есептеп көр:</b> Астана → Түркістан ≈ ${d} км (түзу сызықпен). ${MOUNT_INFO[k].t}: t = s : v = ${d} : ${v} ≈ <b>${nf(d / v, 1)} сағ</b>`; }

// ---------- педагогикалық идея ----------
function renderIdea() { /* мазмұны HTML-де дайын; дереккөздер тізімін толтырамыз */
  const el = $('#credits'); if (el && !el.dataset.done) { el.dataset.done = 1; el.innerHTML = Object.entries(window.PHOTOS || {}).map(([k, p]) => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.file.replace('File:', ''))}</a> — ${esc(p.author)}, ${esc(p.license)}</li>`).join(''); }
}
function renderAuthor() {}


// ======================= АККАУНТТАР: КІРУ, ТІРКЕЛУ, МҰҒАЛІМ КАБИНЕТІ, QR =======================
function refreshUser() {
  const st = ACC.currentStudent(), t = ACC.isTeacher(); const c = $('#userChip');
  c.innerHTML = t ? '👩‍🏫 <b>Мұғалім</b>' : st ? `👤 <b>${esc(st.name || st.login)}</b>` : '👤 <b>Кіру</b>';
  c.classList.toggle('on', !!(st || t));
}
function openCabinet() { openWin(ACC.isTeacher() ? 'teacher' : ACC.currentStudent() ? 'me' : 'auth'); }
function afterLogin() { bindProgress(); refreshUser(); engine.markDone(new Set(WORLDS.filter(w => worldDone(w.id)).map(w => w.id))); engine.setMount(P.mount || 'horse'); refreshMountBtns(); }
let authTab = 'login';
function renderAuth() {
  const el = $('.win[data-win="auth"] .win-body');
  el.innerHTML = `<div class="tabs2"><button data-t="login" class="${authTab === 'login' ? 'on' : ''}">🔑 Кіру</button><button data-t="reg" class="${authTab === 'reg' ? 'on' : ''}">✍️ Тіркелу</button></div>
  ${authTab === 'login' ? `<form class="form" id="fLogin"><label>Логин<input id="lgL" autocomplete="username" required></label><label>Құпиясөз<input id="lgP" type="password" autocomplete="current-password" required></label><button class="btn gold big">Кіру</button><p class="note">Мұғалім де осы жерден кіреді. Логин мен құпиясөзді мұғалімнен ала аласың немесе өзің тіркеле аласың.</p></form>`
  : `<form class="form" id="fReg"><div class="row2"><label>Аты<input id="rgN" required></label><label>Тегі<input id="rgS" required></label></div><div class="row2"><label>Сынып<input id="rgC" placeholder="мысалы 6 «Ә»" required></label><label>Логин (латынша)<input id="rgL" placeholder="ali.serik" required></label></div><label>Құпиясөз (кемінде 4 таңба)<input id="rgP" type="password" autocomplete="new-password" required></label><button class="btn gold big">Тіркелу</button></form>`}
  <div class="fb bad" id="authErr" hidden></div><p class="note">ℹ️ Деректер осы құрылғының браузерінде сақталады. Басқа құрылғыда ойнасаң, «Менің нәтижем» бөліміндегі нәтиже кодын мұғаліміңе жібер.</p>`;
  $$('.tabs2 button', el).forEach(b => b.onclick = () => { authTab = b.dataset.t; renderAuth(); });
  const err = (m) => { const e = $('#authErr'); e.textContent = m; e.hidden = false; };
  $('#fLogin')?.addEventListener('submit', async (e) => { e.preventDefault(); try { const r = await ACC.login($('#lgL').value, $('#lgP').value); afterLogin(); closeWins(); toast(r.role === 'teacher' ? '👩‍🏫 Мұғалім кабинетіне қош келдіңіз!' : `👋 Сәлем, ${r.student.name}!`); if (r.role === 'teacher') openWin('teacher'); } catch (x) { err(x.message); } });
  $('#rgN')?.addEventListener('input', () => { if (!$('#rgL').dataset.touched) $('#rgL').value = ACC.suggestLogin($('#rgN').value, $('#rgS').value); });
  $('#rgS')?.addEventListener('input', () => { if (!$('#rgL').dataset.touched) $('#rgL').value = ACC.suggestLogin($('#rgN').value, $('#rgS').value); });
  $('#rgL')?.addEventListener('input', () => { $('#rgL').dataset.touched = 1; });
  $('#fReg')?.addEventListener('submit', async (e) => { e.preventDefault(); try { const hadGuest = stars() + medals() > 0; const st = await ACC.addStudent({ name: $('#rgN').value, surname: $('#rgS').value, cls: $('#rgC').value, login: $('#rgL').value, pass: $('#rgP').value, by: 'self' }); if (hadGuest) st.progress = Object.assign(ACC.emptyProgress(), JSON.parse(JSON.stringify(GUEST))); await ACC.login(st.login, $('#rgP').value); afterLogin(); closeWins(); toast(`🎉 Тіркелдің! Логин: ${st.login}`, 4000); } catch (x) { err(x.message); } });
}
function statCards(p) { const S = ACC.stats(p, WORLDS); return `<div class="scards"><div><b>${S.points}</b><span>ұпай</span></div><div><b>${S.stars}/${WORLDS.length * 3}</b><span>★ есеп</span></div><div><b>${S.medals}/${WORLDS.length}</b><span>🏅 медаль</span></div><div><b>${S.sims}</b><span>🧪 тәжірибе</span></div><div><b>${S.done}</b><span>толық ашылған әлем</span></div><div><b>${S.minutes}</b><span>минут</span></div></div>`; }
function worldTable(p) {
  return `<table class="facts wt"><tr><th>Әлем</th><td><b>Есептер</b></td><td><b>Медаль</b></td><td><b>Қате</b></td><td><b>Уақыт</b></td></tr>${WORLDS.map(w => { const n = (p.solved?.[w.id] || []).length; const wr = [0, 1, 2].reduce((a, i) => a + (p.tries?.[w.id + ':' + i] || 0), 0); const tm = Math.round((p.time?.[w.id] || 0) / 60); if (!n && !p.visited?.[w.id] && !p.adal?.[w.id]) return ''; return `<tr><th>${esc(w.short)}</th><td>${'★'.repeat(n)}${'☆'.repeat(3 - n)}</td><td>${p.adal?.[w.id] ? '🏅' : '—'}</td><td>${wr}</td><td>${tm} мин</td></tr>`; }).join('') || '<tr><td colspan="5">Әзірге әлемге кірмеген</td></tr>'}</table>`;
}
async function renderMe() {
  const st = ACC.currentStudent(); const el = $('.win[data-win="me"] .win-body'); if (!st) { openWin('auth'); return; }
  el.innerHTML = `<div class="me-head"><div class="ava">${esc((st.name || '?')[0])}</div><div><h3>${esc(st.name)} ${esc(st.surname)}</h3><p>${esc(st.cls)} · логин: <b>${esc(st.login)}</b></p></div><button class="btn ghost sm" id="meOut">Шығу</button></div>
  ${statCards(P)}<details open><summary>🌍 Әлемдер бойынша нәтиже</summary>${worldTable(P)}</details>
  <details><summary>📤 Нәтижені мұғалімге жіберу</summary><p class="note">Басқа құрылғыда (үйде, телефонда) ойнасаң, осы кодты көшіріп, мұғаліміңе жібер (WhatsApp, e-mail). Мұғалім оны кабинетте қосады.</p><textarea id="meCode" readonly rows="4"></textarea><button class="btn gold sm" id="meCopy">📋 Кодты көшіру</button></details>`;
  $('#meOut').onclick = () => { ACC.logout(); afterLogin(); closeWins(); toast('Сен жүйеден шықтың'); };
  $('#meCode').value = await ACC.exportCode(st);
  $('#meCopy').onclick = () => { $('#meCode').select(); try { navigator.clipboard.writeText($('#meCode').value); } catch (e) { document.execCommand('copy'); } toast('📋 Код көшірілді'); };
}
let tTab = 'list', tSel = null, tCls = '';
const ago = (t) => { if (!t) return '—'; const s = (Date.now() - t) / 1000; if (s < 60) return 'жаңа ғана'; if (s < 3600) return Math.round(s / 60) + ' мин бұрын'; if (s < 86400) return Math.round(s / 3600) + ' сағ бұрын'; return Math.round(s / 86400) + ' күн бұрын'; };
function renderTeacher() {
  if (!ACC.isTeacher()) { openWin('auth'); return; }
  const D = ACC.db(); const el = $('.win[data-win="teacher"] .win-body'); const classes = [...new Set(D.students.map(s => s.cls).filter(Boolean))].sort();
  const list = D.students.filter(s => !tCls || s.cls === tCls).map(s => ({ s, S: ACC.stats(s.progress || {}, WORLDS) })).sort((a, b) => b.S.points - a.S.points);
  const tabs = [['list', '👥 Оқушылар'], ['add', '➕ Оқушы қосу'], ['stats', '📊 Статистика'], ['import', '📥 Нәтиже қабылдау'], ['set', '⚙️ Баптаулар']];
  let body = '';
  if (tTab === 'list') {
    body = `<div class="trow"><label>Сынып: <select id="tCls"><option value="">Барлығы</option>${classes.map(c => `<option ${c === tCls ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label><span class="note">Барлығы: ${list.length} оқушы</span><button class="btn ghost sm" id="tCsv">⬇️ Excel (CSV)</button></div>
    <div class="tscroll"><table class="ttable"><thead><tr><th>#</th><th>Оқушы</th><th>Сынып</th><th>Логин</th><th>Ұпай</th><th>★</th><th>🏅</th><th>🧪</th><th>Қате</th><th>Уақыт</th><th>Соңғы кіру</th><th></th></tr></thead><tbody>
    ${list.map(({ s, S }, i) => `<tr data-id="${s.id}" class="${tSel === s.id ? 'sel' : ''}"><td>${i + 1}</td><td><b>${esc(s.name)} ${esc(s.surname)}</b>${s.by === 'self' ? ' <small>өзі тіркелген</small>' : s.by === 'code' ? ' <small>код арқылы</small>' : ''}</td><td>${esc(s.cls)}</td><td><code>${esc(s.login)}</code></td><td><b>${S.points}</b></td><td>${S.stars}</td><td>${S.medals}</td><td>${S.sims}</td><td>${S.wrong}</td><td>${S.minutes} мин</td><td>${ago(s.lastSeen)}</td><td class="acts"><button data-pw="${s.id}" title="Құпиясөзді жаңарту">🔑</button><button data-del="${s.id}" title="Жою">🗑</button></td></tr>`).join('') || '<tr><td colspan="12">Әзірге оқушы жоқ. «Оқушы қосу» бөлімінен қосыңыз немесе оқушылар өздері тіркеледі.</td></tr>'}</tbody></table></div><div id="tDetail"></div>`;
  } else if (tTab === 'add') {
    body = `<form class="form" id="tAdd"><div class="row2"><label>Аты<input id="taN" required></label><label>Тегі<input id="taS" required></label></div><div class="row2"><label>Сынып<input id="taC" placeholder="6 «Ә»" required></label><label>Логин (бос қалдырсаңыз — автоматты)<input id="taL"></label></div><label>Құпиясөз (бос қалдырсаңыз — автоматты)<input id="taP"></label><button class="btn gold">➕ Қосу</button></form>
    <details><summary>📋 Тізіммен қосу (бір жолға бір оқушы: Аты Тегі, Сынып)</summary><textarea id="taBulk" rows="6" placeholder="Әли Серік, 6Ә&#10;Аружан Нұрлан, 6Ә"></textarea><button class="btn ghost sm" id="taBulkBtn">Барлығын қосу</button></details><div id="taOut"></div>`;
  } else if (tTab === 'stats') {
    const n = D.students.length || 1; const rows = WORLDS.map(w => { const c = D.students.filter(s => (s.progress?.solved?.[w.id] || []).length === 3).length; const v = D.students.filter(s => s.progress?.visited?.[w.id]).length; const wr = D.students.reduce((a, s) => a + [0, 1, 2].reduce((b, i) => b + (s.progress?.tries?.[w.id + ':' + i] || 0), 0), 0); return { w, c, v, wr }; });
    const hard = []; for (const w of WORLDS) w.tasks.forEach((t, i) => { const k = w.id + ':' + i; const wr = D.students.reduce((a, s) => a + (s.progress?.tries?.[k] || 0), 0); if (wr) hard.push({ w, t, wr }); }); hard.sort((a, b) => b.wr - a.wr);
    const avg = D.students.length ? Math.round(D.students.reduce((a, s) => a + ACC.stats(s.progress || {}, WORLDS).points, 0) / D.students.length) : 0;
    body = `<div class="scards"><div><b>${D.students.length}</b><span>оқушы</span></div><div><b>${avg}</b><span>орташа ұпай</span></div><div><b>${D.students.reduce((a, s) => a + ACC.stats(s.progress || {}, WORLDS).stars, 0)}</b><span>шешілген есеп</span></div><div><b>${D.students.reduce((a, s) => a + ACC.stats(s.progress || {}, WORLDS).medals, 0)}</b><span>медаль</span></div></div>
    <details open><summary>🌍 Әлемдер бойынша</summary><table class="ttable"><thead><tr><th>Әлем</th><th>Кірген</th><th>3 есепті шешкен</th><th>Қате жауаптар</th><th>Үлгерім</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.w.short)}</td><td>${r.v}</td><td>${r.c}</td><td>${r.wr}</td><td><div class="bar"><i style="width:${Math.round(r.c / n * 100)}%"></i></div></td></tr>`).join('')}</tbody></table></details>
    <details><summary>⚠️ Ең қиын есептер (қате жауаптар саны)</summary><ol>${hard.slice(0, 10).map(h => `<li><b>${esc(h.w.short)}</b> · ${esc(h.t.n)} — ${h.wr} қате</li>`).join('') || '<li>Әзірге қате жоқ</li>'}</ol></details>`;
  } else if (tTab === 'import') {
    body = `<p class="note">Оқушы басқа құрылғыда ойнаса, «Менің нәтижем → Нәтижені мұғалімге жіберу» бөліміндегі кодты сізге жібереді. Кодты осында қойыңыз — нәтиже оқушы тізіміне қосылады.</p><textarea id="tiCode" rows="5" placeholder="DTT1..."></textarea><button class="btn gold" id="tiBtn">📥 Қабылдау</button><div id="tiOut"></div>
    <details><summary>💾 Барлық деректердің сақтық көшірмесі</summary><p class="note">Барлық оқушылар мен нәтижелерді файлға сақтап, басқа компьютерде ашуға болады.</p><button class="btn ghost sm" id="tExp">⬇️ JSON файлға сақтау</button> <label class="btn ghost sm">⬆️ Файлдан жүктеу<input type="file" id="tImp" accept=".json" hidden></label></details>`;
  } else if (tTab === 'set') {
    body = `${ACC.teacherIsDefault() ? '<div class="fb hint">⚠️ Сіз әдепкі құпиясөзді қолданып отырсыз. Қауіпсіздік үшін оны өзгертіңіз.</div>' : ''}<form class="form" id="tSet"><label>Жаңа логин<input id="tsL" value="${esc(D.teacher.login)}" required></label><label>Жаңа құпиясөз (кемінде 6 таңба)<input id="tsP" type="password" autocomplete="new-password" required></label><button class="btn gold">Сақтау</button></form><div id="tsOut"></div><hr><button class="btn ghost sm" id="tOut">Кабинеттен шығу</button>`;
  }
  el.innerHTML = `<div class="tabs2">${tabs.map(([k, l]) => `<button data-t="${k}" class="${tTab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}`;
  $$('.tabs2 button', el).forEach(b => b.onclick = () => { tTab = b.dataset.t; renderTeacher(); });
  $('#tCls')?.addEventListener('change', (e) => { tCls = e.target.value; renderTeacher(); });
  $$('.ttable tr[data-id]', el).forEach(tr => tr.onclick = (e) => { if (e.target.closest('button')) return; tSel = tr.dataset.id; renderTeacher(); });
  $$('[data-del]', el).forEach(b => b.onclick = () => { const s = ACC.studentById(b.dataset.del); if (s && confirm(`${s.name} ${s.surname} оқушысын және оның барлық нәтижесін жою керек пе?`)) { ACC.removeStudent(s.id); if (tSel === s.id) tSel = null; renderTeacher(); toast('🗑 Оқушы жойылды'); } });
  $$('[data-pw]', el).forEach(b => b.onclick = async () => { const s = ACC.studentById(b.dataset.pw); const np = ACC.genPassword(); await ACC.resetPassword(s.id, np); alert(`${s.name} ${s.surname}\nЛогин: ${s.login}\nЖаңа құпиясөз: ${np}`); });
  $('#tCsv')?.addEventListener('click', () => { const rows = [['Оқушы', 'Сынып', 'Логин', 'Ұпай', 'Есеп', 'Медаль', 'Тәжірибе', 'Қате', 'Минут', 'Соңғы кіру', ...WORLDS.map(w => w.short)]]; for (const { s, S } of list) rows.push([`${s.name} ${s.surname}`, s.cls, s.login, S.points, S.stars, S.medals, S.sims, S.wrong, S.minutes, s.lastSeen ? new Date(s.lastSeen).toLocaleString('ru-RU') : '', ...WORLDS.map(w => (s.progress?.solved?.[w.id] || []).length + (s.progress?.adal?.[w.id] ? '+🏅' : ''))]); download('nategeler.csv', '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n'), 'text/csv'); });
  if (tTab === 'list' && tSel) { const s = ACC.studentById(tSel); if (s) { const p = Object.assign(ACC.emptyProgress(), s.progress); const name = (k) => ({ task: 'Есеп', adal: '«Адал азамат»', sim: 'Симулятор', visit: 'Әлемге кірді' }[k] || k);
    $('#tDetail').innerHTML = `<div class="tdet"><h3>${esc(s.name)} ${esc(s.surname)} <small>${esc(s.cls)} · ${esc(s.login)}</small></h3>${statCards(p)}${worldTable(p)}<details><summary>🕑 Соңғы әрекеттер</summary><ol class="tlog">${(p.log || []).slice(-40).reverse().map(e => { const w = W_BY[e.w]; return `<li><span>${new Date(e.t).toLocaleString('ru-RU')}</span> · ${name(e.k)} · ${esc(w?.short || e.w)}${e.i != null ? ` · ${e.i + 1}-есеп` : ''}${e.s ? ' · ' + esc(SIM_INFO[e.s]?.t || e.s) : ''}${e.ok === 1 ? ' ✓' : e.ok === 0 ? ` ✗${e.a ? ' (' + esc(e.a) + ')' : ''}` : ''}</li>`; }).join('') || '<li>Әрекет жоқ</li>'}</ol></details></div>`; } }
  $('#tAdd')?.addEventListener('submit', async (e) => { e.preventDefault(); try { const pass = $('#taP').value.trim() || ACC.genPassword(); const s = await ACC.addStudent({ name: $('#taN').value, surname: $('#taS').value, cls: $('#taC').value, login: $('#taL').value || ACC.suggestLogin($('#taN').value, $('#taS').value), pass }); $('#taOut').innerHTML = loginCards([{ s, pass }]); $('#tAdd').reset(); } catch (x) { $('#taOut').innerHTML = `<div class="fb bad">${esc(x.message)}</div>`; } });
  $('#taBulkBtn')?.addEventListener('click', async () => { const out = []; const errs = []; for (const line of $('#taBulk').value.split('\n').map(l => l.trim()).filter(Boolean)) { const [nm, cls] = line.split(',').map(x => (x || '').trim()); const [name, ...rest] = nm.split(/\s+/); try { const pass = ACC.genPassword(); const s = await ACC.addStudent({ name, surname: rest.join(' '), cls, login: ACC.suggestLogin(name, rest.join(' ')), pass }); out.push({ s, pass }); } catch (x) { errs.push(line + ': ' + x.message); } } $('#taOut').innerHTML = loginCards(out) + (errs.length ? `<div class="fb bad">${errs.map(esc).join('<br>')}</div>` : ''); });
  $('#tiBtn')?.addEventListener('click', async () => { try { const s = await ACC.importCode($('#tiCode').value); $('#tiOut').innerHTML = `<div class="fb ok">✓ ${esc(s.name)} ${esc(s.surname)} (${esc(s.login)}) нәтижесі қосылды. Ұпай: ${ACC.stats(s.progress, WORLDS).points}</div>`; $('#tiCode').value = ''; } catch (x) { $('#tiOut').innerHTML = `<div class="fb bad">${esc(x.message)}</div>`; } });
  $('#tExp')?.addEventListener('click', () => download('uaqytmath-oqushylar.json', ACC.exportAll(), 'application/json'));
  $('#tImp')?.addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; try { const n = ACC.importAll(await f.text()); toast(`✓ ${n} оқушы жүктелді`); renderTeacher(); } catch (x) { alert(x.message); } });
  $('#tSet')?.addEventListener('submit', async (e) => { e.preventDefault(); try { await ACC.setTeacher($('#tsL').value, $('#tsP').value); $('#tsOut').innerHTML = '<div class="fb ok">✓ Сақталды. Келесі жолы жаңа логин мен құпиясөзбен кіріңіз.</div>'; } catch (x) { $('#tsOut').innerHTML = `<div class="fb bad">${esc(x.message)}</div>`; } });
  $('#tOut')?.addEventListener('click', () => { ACC.logout(); afterLogin(); closeWins(); toast('Кабинеттен шықтыңыз'); });
}
function loginCards(arr) { if (!arr.length) return ''; return `<div class="fb ok">✓ Қосылды: ${arr.length} оқушы. Логин-құпиясөз карточкаларын басып шығарып, оқушыларға таратыңыз.</div><div class="lcards">${arr.map(({ s, pass }) => `<div class="lcard"><b>${esc(s.name)} ${esc(s.surname)}</b><small>${esc(s.cls)}</small><span>Логин: <code>${esc(s.login)}</code></span><span>Құпиясөз: <code>${esc(pass)}</code></span><em>${esc(PAGES_URL)}</em></div>`).join('')}</div><button class="btn ghost sm" onclick="window.print()">🖨 Басып шығару</button>`; }
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
function renderQR() {
  const box = $('#qrBox'); box.innerHTML = ''; $('#qrUrl').textContent = PAGES_URL; $('#qrUrl').href = PAGES_URL;
  if (window.QRCode) { new window.QRCode(box, { text: PAGES_URL, width: 300, height: 300, colorDark: '#0a1430', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M }); }
  else box.innerHTML = `<img src="assets/img/qr.png" alt="QR" width="300" height="300">`;
  $('#qrDl').onclick = () => { const c = box.querySelector('canvas'); const a = document.createElement('a'); a.download = 'uaqytmath-qr.png'; a.href = c ? c.toDataURL('image/png') : 'assets/img/qr.png'; a.click(); };
  $('#qrCopy').onclick = () => { try { navigator.clipboard.writeText(PAGES_URL); toast('📋 Сілтеме көшірілді'); } catch (e) {} };
}

// ======================= ТЕСТ РЕЖИМІ (?test=...) =======================
function runTest() {
  const q = new URLSearchParams(location.search); const t = q.get('test'); if (!t) return; VO.setMuted(true);
  const [kind, id] = t.split(':');
  if (kind === 'world') { const w = W_BY[id]; curWorld = w; document.body.dataset.view = 'world'; engine.enterWorld(w, { solved: [], adal: false }); $('#wTitle').textContent = w.name; $('#wYear').textContent = w.year; renderWorldStars(); const tool = q.get('tool'); if (tool) { tourOn = true; tourIdx = 0; $('#tourBar').hidden = false; renderTourChips(); engine.showTool(tool, true); if (tool === 'all') engine.showAllTools(); } const sim = q.get('sim'); if (sim) { openSim(sim); engine.camera.position.copy(engine.tour.view); engine._look = engine.tour.focus.clone(); engine.camera.lookAt(engine._look); if (q.get('run')) setTimeout(() => { $('#simRun').click(); if (q.get('ff')) for (let i = 0; i < 600; i++) simH?.update(.05); }, 200); } }
  else if (kind === 'map') { location.hash = 'map'; engine.setMount(id || 'horse'); }
  else if (kind === 'win') { if (id === 'book') { openBook(0, WORLDS[4]); } else if (id === 'dilemma') openDilemma(WORLDS[4]); else location.hash = id; }
  else if (kind === 'warp') timeTravel(W_BY[id || 'turkistan']);
}

boot();
