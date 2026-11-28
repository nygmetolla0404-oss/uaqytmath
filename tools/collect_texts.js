// JXA: osascript -l JavaScript tools/collect_texts.js "<жоба папкасы>" → tools/texts.json
ObjC.import('Foundation');
function run(argv) {
  const root = argv[0];
  const read = (p) => $.NSString.stringWithContentsOfFileEncodingError(root + '/' + p, $.NSUTF8StringEncoding, null).js;
  const src = (read('js/content2.js') + '\n' + read('js/content.js')).replace(/^export /gm, '').replace(/^import .*$/gm, '');
  const out = eval(src + '\n;(() => { const t = []; for (const w of WORLDS) { for (const s of w.tour) t.push(s.t); for (const k of w.tasks) t.push(k.t); t.push(w.adal.q); } for (const k in PHRASES) t.push(PHRASES[k]); return t; })()');
  const s = $.NSString.alloc.initWithUTF8String(JSON.stringify(out, null, 1));
  s.writeToFileAtomicallyEncodingError(root + '/tools/texts.json', true, $.NSUTF8StringEncoding, null);
  return out.length + ' мәтін';
}
