// DIGITAL TIME TRAVEL — оқушы және мұғалім аккаунттары (браузерде сақталады: localStorage).
// GitHub Pages — статикалық хостинг, ортақ сервер жоқ. Сондықтан деректер осы құрылғыда сақталады;
// басқа құрылғыдағы оқушылар нәтижесін «нәтиже коды» арқылы мұғалімге жібереді.

const KEY = 'dtt-accounts-v1';
// Әдепкі мұғалім: логин «mugalim», құпиясөз «Embi2026» (алғашқы кіруден кейін «Баптаулар» бөлімінде өзгертіңіз)
const DEFAULT_TEACHER = { login: 'mugalim', hash: '52f90748b8b2c44f737bb3e91d09d290cebfaa3e82ad2c1600d54b317aba31cd', name: 'Мұғалім' };

export function emptyProgress() { return { solved: {}, adal: {}, sims: {}, visited: {}, tries: {}, time: {}, log: [], mount: 'horse' }; }
let DB = null;
function load() {
  if (DB) return DB;
  try { DB = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { DB = null; }
  if (!DB || typeof DB !== 'object') DB = {};
  DB.teacher ||= { ...DEFAULT_TEACHER }; DB.students ||= []; DB.session ||= null;
  return DB;
}
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(DB)); return true; } catch (e) { return false; } }
export const db = () => load();

async function sha256(text) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h1 = 0x811c9dc5, h2 = 0x1234567; for (const c of new TextEncoder().encode(text)) { h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 ^ c, 2246822519) >>> 0; } return 'f' + h1.toString(16) + h2.toString(16); }
}
export const passHash = (login, pass) => sha256(`dtt:${String(login).trim().toLowerCase()}:${pass}`);
export const normLogin = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, '.');

const TR = { а: 'a', ә: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'i', к: 'k', қ: 'q', л: 'l', м: 'm', н: 'n', ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ұ: 'u', ү: 'u', ф: 'f', х: 'h', һ: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'y', і: 'i', ь: '', э: 'e', ю: 'iu', я: 'ia' };
export const translit = (s) => String(s || '').toLowerCase().split('').map(c => TR[c] ?? (/[a-z0-9]/.test(c) ? c : '')).join('');
export function suggestLogin(name, surname) {
  const base = [translit(name), translit(surname)].filter(Boolean).join('.') || 'oqushy'; let l = base, n = 2;
  while (findStudent(l)) l = base + n++; return l;
}
export function genPassword() { const A = 'abcdefghjkmnpqrstuvwxyz', D = '23456789'; let p = ''; for (let i = 0; i < 4; i++) p += A[Math.floor(Math.random() * A.length)]; for (let i = 0; i < 4; i++) p += D[Math.floor(Math.random() * D.length)]; return p; }

export const findStudent = (login) => load().students.find(s => s.login === normLogin(login));
export const studentById = (id) => load().students.find(s => s.id === id);
export async function addStudent({ name, surname, cls, login, pass, by = 'teacher' }) {
  load(); login = normLogin(login) || suggestLogin(name, surname);
  if (!/^[a-z0-9._-]{3,30}$/.test(login)) throw new Error('Логин тек латын әріптері, сан, нүкте: 3–30 таңба');
  if (findStudent(login) || login === DB.teacher.login) throw new Error('Бұл логин бос емес');
  if (!pass || pass.length < 4) throw new Error('Құпиясөз кемінде 4 таңба болуы керек');
  const s = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), login, name: String(name || '').trim(), surname: String(surname || '').trim(), cls: String(cls || '').trim(), hash: await passHash(login, pass), by, created: Date.now(), lastSeen: 0, progress: emptyProgress() };
  DB.students.push(s); persist(); return s;
}
export function removeStudent(id) { load(); DB.students = DB.students.filter(s => s.id !== id); if (DB.session?.id === id) DB.session = null; persist(); }
export async function resetPassword(id, pass) { const s = studentById(id); if (!s) return; s.hash = await passHash(s.login, pass); persist(); }
export async function login(loginStr, pass) {
  load(); const l = normLogin(loginStr); const h = await passHash(l, pass);
  if (l === DB.teacher.login && h === DB.teacher.hash) { DB.session = { role: 'teacher' }; persist(); return { role: 'teacher' }; }
  const s = findStudent(l); if (s && s.hash === h) { DB.session = { role: 'student', id: s.id }; s.lastSeen = Date.now(); persist(); return { role: 'student', student: s }; }
  throw new Error('Логин немесе құпиясөз қате');
}
export function logout() { load(); DB.session = null; persist(); }
export const session = () => load().session;
export const currentStudent = () => { const s = load().session; return s?.role === 'student' ? studentById(s.id) : null; };
export const isTeacher = () => load().session?.role === 'teacher';
export async function setTeacher(loginStr, pass, name) { load(); const l = normLogin(loginStr); if (!/^[a-z0-9._-]{3,30}$/.test(l)) throw new Error('Логин тек латын әріптері мен сандар'); if (findStudent(l)) throw new Error('Бұл логин оқушыда бар'); if (!pass || pass.length < 6) throw new Error('Құпиясөз кемінде 6 таңба'); DB.teacher = { login: l, hash: await passHash(l, pass), name: name || DB.teacher.name }; persist(); }
export const teacherIsDefault = () => load().teacher.hash === DEFAULT_TEACHER.hash;

// ---------- нәтиже коды (оқушы → мұғалім) ----------
const b64u = { enc: (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), dec: (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0)) };
async function zip(str) { const u8 = new TextEncoder().encode(str); if (!window.CompressionStream) return 'J' + b64u.enc(u8); const cs = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw')); return 'Z' + b64u.enc(new Uint8Array(await new Response(cs).arrayBuffer())); }
async function unzip(code) { const t = code.trim().replace(/\s/g, ''); const kind = t[0], body = t.slice(1); const u8 = b64u.dec(body); if (kind === 'J') return new TextDecoder().decode(u8); const ds = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return new TextDecoder().decode(await new Response(ds).arrayBuffer()); }
export async function exportCode(s) { const p = { ...s.progress, log: (s.progress.log || []).slice(-60) }; return 'DTT1' + await zip(JSON.stringify({ login: s.login, name: s.name, surname: s.surname, cls: s.cls, t: Date.now(), p })); }
function mergeProgress(a, b) {
  const m = { ...emptyProgress(), ...a };
  for (const [w, arr] of Object.entries(b.solved || {})) m.solved[w] = [...new Set([...(m.solved[w] || []), ...arr])].sort();
  for (const k of ['adal', 'sims', 'visited']) m[k] = { ...(m[k] || {}), ...(b[k] || {}) };
  for (const [k, v] of Object.entries(b.tries || {})) m.tries[k] = Math.max(m.tries[k] || 0, v);
  for (const [k, v] of Object.entries(b.time || {})) m.time[k] = Math.max(m.time[k] || 0, v);
  const seen = new Set((m.log || []).map(e => e.t + e.k)); m.log = [...(m.log || []), ...(b.log || []).filter(e => !seen.has(e.t + e.k))].sort((x, y) => x.t - y.t).slice(-300);
  return m;
}
export async function importCode(code) {
  load(); const t = code.trim(); if (!t.startsWith('DTT1')) throw new Error('Код танылмады'); const o = JSON.parse(await unzip(t.slice(4)));
  let s = findStudent(o.login);
  if (!s) { s = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), login: normLogin(o.login), name: o.name, surname: o.surname, cls: o.cls, hash: '', by: 'code', created: Date.now(), lastSeen: o.t, progress: emptyProgress() }; DB.students.push(s); }
  s.progress = mergeProgress(s.progress, o.p); s.lastSeen = Math.max(s.lastSeen || 0, o.t); persist(); return s;
}
export function exportAll() { load(); return JSON.stringify({ v: 1, exported: Date.now(), students: DB.students }, null, 1); }
export function importAll(json) { load(); const o = JSON.parse(json); if (!Array.isArray(o.students)) throw new Error('Файл форматы қате'); let n = 0; for (const st of o.students) { const s = findStudent(st.login); if (s) s.progress = mergeProgress(s.progress, st.progress || {}); else { DB.students.push(st); } n++; } persist(); return n; }

// ---------- статистика ----------
export function stats(p, worlds) {
  const stars = Object.values(p.solved || {}).reduce((a, s) => a + s.length, 0);
  const medals = Object.values(p.adal || {}).filter(Boolean).length; const sims = Object.keys(p.sims || {}).length;
  const done = worlds.filter(w => (p.solved?.[w.id] || []).length === 3 && p.adal?.[w.id]).length;
  const visited = Object.keys(p.visited || {}).filter(k => k !== 'map').length;
  const wrong = Object.values(p.tries || {}).reduce((a, v) => a + v, 0);
  const minutes = Math.round(Object.values(p.time || {}).reduce((a, v) => a + v, 0) / 60);
  const points = stars * 10 + medals * 5 + sims * 3;
  return { stars, medals, sims, done, visited, wrong, minutes, points };
}
