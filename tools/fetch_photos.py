# Wikimedia Commons фотоларын жүктейді → assets/img/*.jpg және js/photos.js (авторлары мен лицензиялары)
import json, os, sys, time, urllib.request, urllib.parse, re, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'EduSiteBuilder/1.0 (educational project)'}
FILES = {
 'yasawi': 'File:Mausoleum of Khoja Ahmed Yasawi in Turkistan 2.jpg',
 'yasawi2': 'File:Mausoleum of Khoja Ahmed Yasavi in Turkestan, Kazakhstan.jpg',
 'baiterek': 'File:Baiterek.jpg',
 'baiterek_view': 'File:View from Bayterek tower.jpg',
 'aisha': 'File:Aisha Bibi mausoleum front 01.jpg',
 'otrar': 'File:Otrar aerial view from May 2016.jpg',
 'goldman': 'File:Golden Man (Issyk kurgan).jpg',
 'goldbelt': 'File:Issyk kurgan (Golden Man belt).jpg',
 'farabi': 'File:Al-Farabi, 20 Tenge, Kazakhstan,1993.jpg',
 'satbayev': 'File:Stamp of Kazakhstan cropped Satbayev.jpg',
 'valikhanov': 'File:USSR stamp Ch.Valikhanov 1965 4k.jpg',
 'baikonur': 'File:Soyuz TMA-5 launch.jpg',
 'botai': 'File:Illustration of Botai house structure.png',
 'embi': 'File:Эмба, Казахстан - panoramio (3) (cropped).jpg',
 'mugalzhar': 'File:Mugalzhar.JPG',
 'shanyrak': 'File:Kazakh Shangrak.jpg',
}
api = 'https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1100&format=json&titles='
out = {}
prev = os.path.join(ROOT, 'js/photos.js')
if os.path.exists(prev): out = json.loads(open(prev, encoding='utf-8').read()[len('window.PHOTOS='):-2])
def get(u, n=0):
    try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA)).read()
    except urllib.error.HTTPError as e:
        if e.code == 429 and n < 6: time.sleep(8 * (n + 1)); return get(u, n + 1)
        raise
for k, t in FILES.items():
    if k in out and os.path.exists(os.path.join(ROOT, out[k]['src'])): continue
    time.sleep(3)
    d = json.loads(get(api + urllib.parse.quote(t)))
    p = next(iter(d['query']['pages'].values()))
    if 'imageinfo' not in p: print('MISSING', k, t); continue
    ii = p['imageinfo'][0]; m = ii['extmetadata']
    strip = lambda s: html.unescape(re.sub('<[^>]+>', '', s or '')).strip()
    time.sleep(2); data = get(ii.get('thumburl') or ii['url'])
    ext = '.png' if (ii.get('thumburl') or ii['url']).lower().endswith('.png') else '.jpg'
    open(os.path.join(ROOT, 'assets/img', k + ext), 'wb').write(data)
    out[k] = {'src': 'assets/img/' + k + ext, 'file': t, 'url': ii['descriptionurl'], 'author': strip(m.get('Artist', {}).get('value'))[:80], 'license': strip(m.get('LicenseShortName', {}).get('value'))}
    open(prev, 'w', encoding='utf-8').write('window.PHOTOS=' + json.dumps(out, ensure_ascii=False) + ';\n')
    print(k, len(data), out[k]['license'], out[k]['author'])
open(os.path.join(ROOT, 'js/photos.js'), 'w', encoding='utf-8').write('window.PHOTOS=' + json.dumps(out, ensure_ascii=False) + ';\n')
