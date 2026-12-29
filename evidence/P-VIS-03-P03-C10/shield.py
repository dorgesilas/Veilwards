"""Complement the two front views with the rear face of Bran's shield."""
from pathlib import Path
import base64, json, os
from playwright.sync_api import sync_playwright

d=Path('evidence/P-VIS-03-P03-C10')
marker='scheduleFrame();\n})();'
hook=Path('tests/miniature/articulation/view.js').read_text()
with sync_playwright() as pw, (d/'shield.jsonl').open('w') as log:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for tag in ('P03-C09','P03-C10'):
        p=b.new_page(offline=True,viewport=dict(width=640,height=640))
        p.set_default_timeout(120000)
        html=next(Path('dist').glob('*'+tag+'*html')).read_text()
        assert html.count(marker)==1
        p.set_content(html.replace(marker,hook+'\n})();'))
        p.wait_for_function('typeof drill==="function"')
        for j,yaw in enumerate((-2.25,-2.65,-3.12)):
            row=p.evaluate("y=>drill('vanguard','idle',y,false)",yaw)
            (d/f'{tag}-back{j}.png').write_bytes(base64.b64decode(row.pop('url').split(',')[1]))
            print(json.dumps(dict(tag=tag,**row)),file=log,flush=True)
        p.close()
    b.close()
