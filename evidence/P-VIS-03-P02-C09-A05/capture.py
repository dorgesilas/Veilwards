"""From repo root at the evidence revision, with Python Playwright and Chromium."""
import hashlib,gzip,json,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
here=Path(__file__).parent
work=Path('dist/a05')
work.mkdir(parents=True,exist_ok=True)
html=next(Path('artifacts/P-VIS-03-P02-C09-A04-M01').glob('*.html')).read_bytes()
assert hashlib.sha256(html).hexdigest()=='084a74f2764720443ea84502a05670c8faa9d9684d8ef22dcd4ca36650b1f1fa'
tests=Path('tests/miniature')
hook='\n'.join(p.read_text() for p in [tests/'parity/trace.js',tests/'prep/record.js',here/'probe.js'])
marker='scheduleFrame();\n})();'
assert html.decode().count(marker)==1
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':960,'height':640},offline=True)
 p.on('pageerror',lambda e:print(str(e)[:300]))
 p.set_content(html.decode().replace(marker,hook+'\n})();'),timeout=90000)
 p.wait_for_function("typeof audit==='function'",timeout=15000)
 for role in ['vanguard','lancer']:
  for mode in ['direct','row','close','return']:
   data=json.loads(gzip.decompress(base64.b64decode(p.evaluate('audit',[role,mode]))))
   key=role+'-'+mode
   for shot in data['screens']:(work/(key+'.png')).write_bytes(base64.b64decode(shot.pop('png')))
   (work/(key+'.gz')).write_bytes(gzip.compress(json.dumps(data).encode()))
   print(key,data['enemies'],[(round(r['t'],2),r['armed']) for r in data['rows'] if 'rank' in r],flush=True)
 b.close()
