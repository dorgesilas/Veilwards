from lab import *
sys.path.insert(0,str(here.with_name('P-VIS-03-P02-C09-A09')))
s=(Path(sys.path[0])/'controls.py').read_text().replace('*A09*html','*P03-C01_Archer*html')
s=s.replace(' before=read()', '  p.wait_for_timeout(200)\n before=read()')
s=s.replace(" for key in '2112':"," p.keyboard.press('3');assert read()[:2]==['archer',[2]]\n for key in '2112':")
s=s.replace("for role in ['vanguard','lancer']:","for role in ['vanguard','lancer','archer']:")
exec(s)
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page(offline=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.set_content(next(Path('dist').glob('*P03-C01_Archer*html')).read_text(),timeout=90000)
 p.wait_for_selector('#miniLab')
 for key,name in zip('123',['Vanguard','Spearman','Archer']):
  p.keyboard.press(key)
  assert p.get_by_role('button',name=name,exact=True).get_attribute('aria-pressed')=='true'
 assert not errors,errors
 print('offline bytes + role keys OK',b.version)
