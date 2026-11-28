// Қазақша аудиогид: алдын ала жазылған нейрондық дауыс (kk-KZ, edge-tts) + субтитр.
// Файл аты = мәтіннің FNV-1a хэші (tools/make_audio.py дәл осылай есептейді).
export function textKey(text) {
  const b = new TextEncoder().encode(String(text).trim()); let h = 0x811c9dc5;
  for (const x of b) { h ^= x; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
let audio = null, timer = null, muted = false, token = 0;
const sub = () => document.getElementById('sub');
export function stop() { token++; if (audio) { audio.onended = null; audio.pause(); audio = null; } clearTimeout(timer); const s = sub(); if (s) s.hidden = true; document.body.classList.remove('talking'); }
export function setMuted(m) { muted = m; if (m && audio) audio.volume = 0; else if (audio) audio.volume = 1; }
export const isMuted = () => muted;
export const hasAudio = (text) => !!(window.AUDIO_KEYS && window.AUDIO_KEYS[textKey(text)]);
/** мәтінді айтып, субтитр көрсетеді; біткенде onEnd шақырылады */
export function say(text, onEnd, opt = {}) {
  stop(); const my = ++token; const s = sub();
  if (s && !opt.silentSub) { s.querySelector('p').textContent = text; s.hidden = false; }
  document.body.classList.add('talking');
  const fin = () => { if (my !== token) return; document.body.classList.remove('talking'); if (s) s.hidden = true; onEnd?.(); };
  const k = textKey(text);
  const est = Math.max(2500, text.length * 62);
  if (window.AUDIO_KEYS && window.AUDIO_KEYS[k]) {
    audio = new Audio('assets/audio/' + k + '.mp3'); audio.volume = muted ? 0 : 1;
    audio.onended = () => { timer = setTimeout(fin, 350); };
    audio.onerror = () => { timer = setTimeout(fin, est); };
    audio.play().catch(() => { timer = setTimeout(fin, est); });
  } else timer = setTimeout(fin, est);
}
/** қысқа дыбыс эффектілері (WebAudio) */
let ac = null;
export function sfx(kind) {
  if (muted) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const now = ac.currentTime; const notes = { ok: [523, 659, 784, 1047], bad: [330, 262], open: [392, 523, 659], coin: [988, 1319], warp: [200, 400, 800, 1600], click: [660] }[kind] || [440];
  notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = kind === 'warp' ? 'sawtooth' : 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, now + i * .09); g.gain.linearRampToValueAtTime(kind === 'warp' ? .05 : .12, now + i * .09 + .02); g.gain.exponentialRampToValueAtTime(.0001, now + i * .09 + .35); o.connect(g).connect(ac.destination); o.start(now + i * .09); o.stop(now + i * .09 + .4); });
}
