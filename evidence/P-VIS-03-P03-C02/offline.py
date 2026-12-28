from lab import *
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page(offline=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 file=next(Path('artifacts/P-VIS-03-P03-C02').glob('*.html'))
 p.set_content(file.read_text())
 p.wait_for_selector('#miniLab')
 for key,name in zip('123',['Vanguard','Spearman','Archer']):
  p.keyboard.press(key)
  assert p.get_by_role('button',name=name,exact=True).get_attribute('aria-pressed')=='true'
 p.wait_for_timeout(500)
 assert not errors,errors
 print('Offline HTML bytes OK',b.version,hashlib.sha256(file.read_bytes()).hexdigest())
