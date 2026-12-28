from check import *
with sync_playwright() as pw:
 b=launch(pw)
 for f in [A,next(Path('dist').glob('*Adaptive*html'))]:
  p=b.new_page(viewport={'width':800,'height':600})
  errors=[];extra=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  def serve(r):
   if r.request.url=='http://localhost/':r.fulfill(content_type='text/html',body=f.read_bytes())
   else:extra.append(r.request.url);r.abort()
  p.route('**/*',serve)
  p.goto('http://localhost/',timeout=90000)
  for name in ['Vanguard','Targets','Attack','Break away','Spearman','March','Stop','Reset']:
   control=p.locator('#miniLab').get_by_role('button',name=name,exact=True)
   control.click(timeout=60000)
   if name in ['Vanguard','Spearman']:assert control.get_attribute('aria-pressed')=='true'
  print(f.name,errors,extra,flush=True)
  assert not errors and not extra
  p.close()
