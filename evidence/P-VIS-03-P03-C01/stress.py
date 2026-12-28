from lab import *
with sync_playwright() as pw:
 b=launch(pw)
 for rigid in ((False,True) if len(sys.argv)>1 else (True,False)):
  for mode in (sys.argv[1:] or ['fire','motion','idle']):
   p=page(b,extra=(here/'stress.js').read_text(),rigid=rigid)
   r=p.evaluate('stress',mode)
   print('rigid' if rigid else 'bend',mode,r,flush=True)
   p.close()
