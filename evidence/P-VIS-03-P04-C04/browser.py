from pathlib import Path
from playwright.sync_api import sync_playwright
import os
D=Path('evidence/P-VIS-03-P04-C04')
D.mkdir(exist_ok=True,parents=True)
html=next(Path('dist').glob('*P04-C04*html')).read_text()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for w,h in [(1024,768),(390,844),(844,390)]:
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
  shot('field')
  p.keyboard.press('3')
  press(buttons.nth(1));shot('alpha')
  if w==1024:
   press(p.get_by_title('Orbit right',exact=True));shot('angle')
  for i in [2,5]:
   if i==5:press(buttons.nth(4));shot('bravo')
   for n in [2,1,0,3]:
    press(buttons.nth(i))
    assert buttons.nth(i).inner_text().endswith(str(n))
    if n==1 and i==5:shot('last')
   press(buttons.nth(i+1))
  press(buttons.first);press(buttons.first)
  assert p.locator('#miniLab header nav:first-child button').nth(2).get_attribute('aria-pressed')=='true'
  for k in '1243':p.keyboard.press(k)
  if w!=1024:
   for j in [1,0,2,3,0]:
    el=p.locator("#miniLab header nav:first-child button").nth(j)
    press(el);assert el.get_attribute("aria-pressed")=="true"
   press(p.get_by_title("Orbit right",exact=True))
  press(p.get_by_role('button',name='RTS',exact=True))
  press(p.get_by_role('button',name='Attack',exact=True))
  assert not errors,errors
  print(w,h,'OK',flush=True)
  p.close()
 b.close()
