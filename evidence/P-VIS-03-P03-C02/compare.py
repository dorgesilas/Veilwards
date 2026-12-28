from lab import *
import gzip,base64
sys.path.insert(0,str(here.with_name('P-VIS-03-P02-C09-A09')))
import check
with sync_playwright() as pw:
 b=launch(pw)
 ps=[check.page(b,next(Path('dist').glob('*'+tag+'*html'))) for tag in ('A10','P03-C01_Archer','P03-C02_Archer')]
 for mode in ['row','loss','switch','return','direct','march']:
  for role in ['vanguard','lancer']:
   for clock in [[[20,20]],[[9,31],[27,13],[16,24],[33,7]]]:
    a,d,c=[gzip.decompress(base64.b64decode(p.evaluate('runTrial',[role,mode,210,clock]))) for p in ps]
    assert a==d==c,(mode,role)
    print(clock,mode,role,hashlib.sha256(c).hexdigest(),flush=True)
