from pathlib import Path
from playwright.sync_api import sync_playwright
import os
D=Path('evidence/P-VIS-03-P04-C03')
D.mkdir(exist_ok=True,parents=True)
html=next(Path('dist').glob('*P04-C03*html')).read_text()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for w,h in [(390,844),(844,390)]:
  p=b.new_page(viewport=dict(width=w,height=h),offline=True,has_touch=w!=1024)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
  p.set_default_timeout(120000);p.set_content(html)
  buttons=p.locator('#riderReview button')
  def shot(name):
   p.wait_for_timeout(300)
   p.screenshot(path=D/f'{name}{w}.png')
  def press(el):
   (el.click if w==1024 else el.tap)()
  buttons.first.wait_for()
  choices=p.locator('#miniLab header nav:first-child button')
  for index in [2,3,1,0]:
   press(choices.nth(index))
   assert choices.nth(index).get_attribute('aria-pressed')=='true'
  press(p.get_by_title('Orbit right',exact=True))
  shot('touch')
  assert not errors,errors
  print(w,h,'touch selection and orbit OK',flush=True)
  p.close()
 b.close()
