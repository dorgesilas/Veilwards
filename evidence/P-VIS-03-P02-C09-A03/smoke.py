from test import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(offline=True,viewport={'width':960,'height':640})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_content(next(Path("dist").glob("*A03*html")).read_text())
 for name in ['RTS','Reset + line','Break away','Spearman','Reset + solo']:
  p.locator('#miniLab').get_by_text(name,exact=True).first.click(timeout=5000)
  p.wait_for_timeout(450)
 print(errors)
