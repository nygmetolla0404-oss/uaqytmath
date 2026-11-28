# js/*.js (ES модульдер) → бір index.html. Сайт file:// арқылы да (екі рет басу), GitHub Pages-те де ашылады.
# Іске қосу: python3 tools/build.py
import os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORDER = ['geo', 'models', 'actors', 'models2', 'vehicles', 'models3', 'sims', 'book', 'content2', 'content', 'voice', 'accounts', 'engine', 'app']
hoist, parts = [], []
for name in ORDER:
    src = open(os.path.join(ROOT, 'js', name + '.js'), encoding='utf-8').read()
    exports = []
    def imp(m):
        stmt = m.group(0); spec = m.group(2)
        if not spec.startswith('./'):
            if stmt not in hoist: hoist.append(stmt)
            return ''
        mod = '__m_' + os.path.basename(spec)[:-3]
        what = m.group(1).strip()
        if what.startswith('* as '): return f'const {what[5:].strip()} = {mod};'
        names = what.strip('{} ').split(',')
        return 'const { ' + ', '.join(n.strip().replace(' as ', ': ') for n in names if n.strip()) + ' } = ' + mod + ';'
    src = re.sub(r"^import\s+(.+?)\s+from\s+'([^']+)';", imp, src, flags=re.M)
    def exp(m):
        exports.append(m.group(2)); return m.group(1) + ' ' + m.group(2)
    src = re.sub(r'^export\s+(async function|function|const|let|class)\s+([A-Za-z_$][\w$]*)', exp, src, flags=re.M)
    parts.append(f'// ===== {name}.js =====\nconst __m_{name} = (() => {{\n{src}\nreturn {{ {", ".join(exports)} }};\n}})();\n')
bundle = '\n'.join(hoist) + '\n' + '\n'.join(parts)
html = open(os.path.join(ROOT, 'src', 'index.html'), encoding='utf-8').read()
html = html.replace('<!--BUNDLE-->', '<script type="module">\n' + bundle.replace('</script', '<\\/script') + '\n</script>')
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(html)
print('index.html:', round(len(html) / 1024), 'KB')
