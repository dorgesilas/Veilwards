"""Verify the payload and optionally smoke the exact document in Chromium."""
import hashlib,base64,sys,re,os
from pathlib import Path
src=next(Path('artifacts/P-VIS-03-P03-C06').glob('*.html')).read_bytes()
text=src.decode()
print(len(src),hashlib.sha256(src).hexdigest(),flush=True)
assert not re.search(r'<script[^>]+src=|<link[^>]+href=["\x27]https?',text)
ids=re.findall(r"threeScript\(atob\('([^']+)'\)",text)
assert len(ids)==2
for key,data in zip(['core','module'],ids):
 assert base64.b64decode(data)==Path('dist/three/three.'+key+'.min.js').read_bytes()
assert 'https://cdn.jsdelivr.net/npm/three' not in text
print('Inline module and both pinned Three assets OK',flush=True)
if '--static' in sys.argv:sys.exit()
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),
  args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for w,h in [(1024,768),(390,844),(844,390)]:
  errors=[]
  p=b.new_page(offline=True,viewport=dict(width=w,height=h),has_touch=w<1000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
  p.set_content(text)
  p.wait_for_selector('#miniLab')
  p.screenshot(path=f'evidence/P-VIS-03-P03-C06/field{w}.png')
  p.locator('#miniLab').get_by_role('button',name='March',exact=True).click()
  p.keyboard.press('4')
  p.locator('#miniLab').get_by_role('button',name='Wound left',exact=True).click()
  for key in '143214':
   p.keyboard.press(key)
   assert p.locator('#miniLab header nav:first-child button').nth(int(key)-1).get_attribute('aria-pressed')=='true'
  p.screenshot(path=f'evidence/P-VIS-03-P03-C06/switch{w}.png')
  for label in ['Wound left','Wound right','Move ally','Focused Mend','Reset','Captain only']:
   button=p.get_by_role('button',name=label,exact=True)
   if w<1000:button.tap()
   else:button.click()
   p.wait_for_timeout(300)
  assert not errors,errors
  print(w,h,'OK');p.close()
