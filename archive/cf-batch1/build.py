#!/usr/bin/env python3
"""Build Veilwards from organized source into both existing release formats.

Only Python's standard library is required. Engine .part files are deliberately
concatenated in filename order into ONE lexical scope: they are not ES modules.
Since v4.4, the engine has evolved through many feature updates; the build
continues to make solo and multiplayer artifacts from the SAME source.
"""
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'
DIST = ROOT / 'dist'
DIST.mkdir(parents=True, exist_ok=True)

parts = sorted((SRC / 'engine').glob('*.part'))
assert len(parts) == 10, f'Expected 10 engine sections, found {len(parts)}'
js = ''.join(f.read_text(encoding='utf-8') for f in parts)
assert js.startswith("import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';")
assert js.rstrip().endswith('})();')
assert "const BUILD_MODE=window.VEILWARDS_BUILD_MODE==='solo'?'solo':'online';" in js

template = (SRC / 'index.template.html').read_text(encoding='utf-8')
css = (SRC / 'styles.css').read_text(encoding='utf-8')
assert template.count('{{INLINE_CSS}}') == 1
html = template.replace('{{INLINE_CSS}}', css)
bridge = (SRC / 'p2p_transport.mjs').read_text(encoding='utf-8')
tag = '<script type="module" src="game3d.mjs"></script>'
assert html.count(tag) == 1

(DIST / 'index.html').write_text(html, encoding='utf-8')
(DIST / 'game3d.mjs').write_text(js, encoding='utf-8')
(DIST / 'p2p_transport.mjs').write_text(bridge, encoding='utf-8')
solo = html.replace(tag, "<script>window.VEILWARDS_BUILD_MODE='solo';</script>\n<script type=\"module\">\n" + js + "\n</script>")
(DIST / 'Veilwards_Combat_Foundations_Batch1_Solo.html').write_text(solo, encoding='utf-8')
# Use a fixed ZIP timestamp so the output hash is reproducible across builds/chats.
with zipfile.ZipFile(DIST / 'Veilwards_Combat_Foundations_Batch1_Itch_Multiplayer.zip', 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for name, content in [('index.html',html), ('game3d.mjs',js), ('p2p_transport.mjs',bridge)]:
        info=zipfile.ZipInfo(name, date_time=(2026,11,12,0,0,0))
        info.compress_type=zipfile.ZIP_DEFLATED
        info.external_attr=0o644<<16
        z.writestr(info, content, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
print('Veilwards release files built in:', DIST)
