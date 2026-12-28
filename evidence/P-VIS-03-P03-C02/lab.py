from pathlib import Path
import sys,json,hashlib
from playwright.sync_api import sync_playwright
here=Path(__file__).parent
def launch(pw):
 return pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
def page(b,ref=False,extra='',rigid=False):
 p=b.new_page(viewport={'width':800,'height':600})
 p.on('pageerror',lambda e:print(e,flush=True))
 src=next(Path('dist').glob('*'+('P03-C01_Archer' if ref else 'P03-C02_Archer')+'*html')).read_text()
 hook=(here/'lab.js').read_text()+extra
 p.route('**/*',lambda r:r.fulfill(body=src.replace('scheduleFrame();\n})();',hook+'\n})();'),content_type='text/html') if r.request.url=='http://localhost/' else r.abort())
 p.goto('http://localhost/')
 p.wait_for_function("typeof boot==='function'",timeout=12000)
 return p
