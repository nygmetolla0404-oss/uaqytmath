# 3D әлемдегі фото-рамкалар үшін кішірейтілген суреттер → js/img3d.js (base64; file:// арқылы ашқанда WebGL үшін қажет)
import os, subprocess, base64, json, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
keys = ['botai', 'goldman', 'farabi', 'aisha', 'yasawi', 'shanyrak', 'valikhanov', 'mugalzhar', 'satbayev', 'baikonur', 'baiterek']
out = {}
tmp = tempfile.mkdtemp()
for k in keys:
    src = os.path.join(ROOT, 'assets/img', k + '.jpg'); dst = os.path.join(tmp, k + '.jpg')
    subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '78', '-Z', '640', src, '--out', dst], check=True, capture_output=True)
    out[k] = 'data:image/jpeg;base64,' + base64.b64encode(open(dst, 'rb').read()).decode()
open(os.path.join(ROOT, 'js/img3d.js'), 'w').write('window.IMG3D=' + json.dumps(out) + ';\n')
print('img3d.js', sum(len(v) for v in out.values()) // 1024, 'KB')
