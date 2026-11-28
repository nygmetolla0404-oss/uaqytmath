# Қазақша аудиогид: tools/texts.json → assets/audio/<хэш>.mp3 (edge-tts, kk-KZ-AigulNeural) + js/audio-keys.js
# 1) osascript -l JavaScript tools/collect_texts.js "$(pwd)"   2) python3 tools/make_audio.py
import asyncio, json, os, sys
import edge_tts
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE = 'kk-KZ-AigulNeural'
import re
RULES = [
  ('R = v² · sin 2α : g', 'эр тең вэ квадрат көбейту синус екі альфа бөлу же'), ('T = 2π√(l : g)', 'тэ тең екі пи көбейту түбір астында эл бөлу же'),
  ('t = √(2h : g)', 'тэ тең түбір астында екі аш бөлу же'), ('g = 10 м/с²', 'же тең 10 метр секунд квадрат'), ('V = үштен екі πr³', 'вэ тең үштен екі пи эр куб'),
  ('V = ', 'вэ тең '), ('T = ', 'тэ тең '), ('x + 2 = 5', 'икс қосу 2 тең 5'), (' x ', ' икс '), ('x неше', 'икс неше'), ('x қосу', 'икс қосу'),
  ('−28 м', 'минус 28 метр'), ('+72 м', 'плюс 72 метр'), ('−3500', 'минус 3500'), ('45°', '45 градус'), ('360°', '360 градус'),
  ('б.з.д.', 'біздің заманымызға дейінгі'), ('XI–XII', 'он бірінші – он екінші'), ('XIX', 'он тоғызыншы'),
  ('S = 4πr²', 'эс тең төрт пи эр квадрат'), ('V = үштен бір πr²h', 'вэ тең үштен бір пи эр квадрат аш'), ('V = πr²h', 'вэ тең пи эр квадрат аш'),
  ('V = үштен төрт πr³', 'вэ тең үштен төрт пи эр куб'), ('S = πr²', 'эс тең пи эр квадрат'), ('C = πd', 'цэ тең пи дэ'),
  ('P = 4a', 'пэ тең төрт а'), ('S = a²', 'эс тең а квадрат'), ('s = v · t', 'эс тең вэ көбейту тэ'), ('m = ρV', 'эм тең ро көбейту вэ'),
  ('tg α = h бөлу d', 'тангенс альфа тең аш бөлу дэ'), ('Т − Қ + Ж = 2', 'тэ минус қу плюс жэ тең екі'), ('Т = 6', 'тэ тең алты'), ('Ж = 8', 'жэ тең сегіз'),
  ('π ≈', 'пи шамамен'), ('≈', 'шамамен'), ('−3500', 'минус 3500'), ('+1465', 'плюс 1465'), ('+20 °C', 'плюс 20 градус'), ('°C', 'градус'),
  ('км/сағ-қа', 'километр сағатқа'), ('км/с', 'километр секундына'), ('м/с', 'метр секундына'), ('г/см³', 'грамм текше сантиметр'), ('см³', 'текше сантиметр'),
  ('м²', 'шаршы метр'), ('м³', 'текше метр'), ('×', 'көбейту'), ('%-ы', ' пайызы'), ('%', ' пайыз'), ('1 : 4 000 000', 'бір бөлу төрт миллион'), (' = ', ' тең '), (' : ', ' бөлу '),
]
def speak(t):
    for a, b in RULES: t = t.replace(a, b)
    t = re.sub(r'(\d) км\b', r'\1 километр', t); t = re.sub(r'(\d) см\b', r'\1 сантиметр', t); t = re.sub(r'(\d) м\b', r'\1 метр', t); t = re.sub(r'(\d) т\b', r'\1 тонна', t)
    return t

def key(t):
    h = 0x811c9dc5
    for b in t.strip().encode('utf-8'): h ^= b; h = (h * 0x01000193) & 0xffffffff
    return '%08x' % h
async def one(t, path):
    for n in range(4):
        try:
            await edge_tts.Communicate(speak(t), VOICE, rate='-4%').save(path)
            if os.path.getsize(path) > 1000: return True
        except Exception as e: print('  қате:', e); await asyncio.sleep(2 + n * 3)
    return False
async def main():
    texts = json.load(open(os.path.join(ROOT, 'tools/texts.json'), encoding='utf-8'))
    d = os.path.join(ROOT, 'assets/audio'); os.makedirs(d, exist_ok=True)
    keys = {}
    for i, t in enumerate(dict.fromkeys(texts)):
        k = key(t); p = os.path.join(d, k + '.mp3')
        if not (os.path.exists(p) and os.path.getsize(p) > 1000):
            ok = await one(t, p); print(i, k, 'OK' if ok else 'FAIL', t[:50], flush=True)
            if not ok: continue
        keys[k] = 1
    open(os.path.join(ROOT, 'js/audio-keys.js'), 'w').write('window.AUDIO_KEYS=' + json.dumps(keys) + ';\n')
    print('барлығы:', len(keys))
asyncio.run(main())
