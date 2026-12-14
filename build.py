#!/usr/bin/env python3
"""Inline engine.js and the preflop table into app.src.html.
Writes index.html (the claude.ai artifact) and docs/ (the installable web app, served by GitHub Pages)."""
import hashlib, json, pathlib
d = pathlib.Path(__file__).parent
src = (d / 'app.src.html').read_text()
engine = (d / 'engine.js').read_text()
table = json.loads((d / 'preflop_table.json').read_text())
assert len(table) == 169
removal = (d / 'removal_table.json').read_text().strip()
model = (d / 'model.js').read_text()
page = src.replace('/*ENGINE*/', engine).replace('/*TABLE*/', json.dumps(table, separators=(',', ':'))).replace('/*REMOVAL*/', removal).replace('/*MODEL*/', model)
(d / 'index.html').write_text(page)

head = '''<meta name="theme-color" content="#0b3324">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="UTH">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
'''
reg = "<script>if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))</script>\n</body>"
pwa = page.replace('content="width=device-width, initial-scale=1"', 'content="width=device-width, initial-scale=1, viewport-fit=cover"', 1)
pwa = pwa.replace('<title>', head + '<title>', 1).replace('</body>', reg, 1)
(d / 'docs' / 'index.html').write_text(pwa)
ver = hashlib.sha1(pwa.encode()).hexdigest()[:10]
(d / 'docs' / 'sw.js').write_text((d / 'sw.src.js').read_text().replace('VERSION', ver))
print('index.html', len(page), '| docs/index.html', len(pwa), '| sw', ver)
