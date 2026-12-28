from lab import *
with sync_playwright() as pw:
 b=launch(pw)
 for ref in (True,False,False,True):
  for mode in ('fire','crowd'):
   p=page(b,ref,(here/'stress.js').read_text().replace('i%17','i%6'))
   r=p.evaluate('stress',mode)
   assert r['bodies']==200 and r['wood']==800 and r['cord']==400 and not r['paths']
   print(json.dumps(['C01' if ref else 'C02',mode,r]),flush=True)
   p.close()
