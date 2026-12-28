"""Unmodified, offline embedded HTML smoke using real Chromium pointer input."""
from check import sync_playwright, launch, inputs
with sync_playwright() as pw:
 b=launch(pw)
 for f in inputs:
  errors=[]
  p=b.new_page(viewport={'width':960,'height':640},offline=True)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_content(f.read_text(),timeout=90000)
  for label in ('Vanguard','Targets','March','Attack','Stop','Break away','Reset','Spearman','Targets','Attack'):
   button=p.locator('#miniLab').get_by_role('button',name=label,exact=True)
   button.click(timeout=60000)
   if label in ('Vanguard','Spearman'):assert button.get_attribute('aria-pressed')=='true'
  assert not errors,errors
  print(f.name,'offline controls passed',flush=True)
  p.close()
