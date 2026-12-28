from lab import *
with sync_playwright() as pw:
 b=launch(pw)
 ps=[page(b,r,(here/'trials.js').read_text()) for r in [True,False]]
 for clock in [[40],[20],[9,31,27,13,16,24,33,7]]:
  for mode in 'solo close long fast pair trio early late kill switch loss ridge march'.split():
   a,c=[p.evaluate('testRun',[mode,clock]) for p in ps]
   c['parity']=a['hash']==c['hash']
   events=[tuple(x[:2]) for x in c['releases']]
   c['duplicate']=len(events)-len(set(events))
   c['missing']=sum(n for t,n,k in c['cues'])-len(events)
   c["completeMissing"]=sum(n-sum(x[0]==t for x in events) for t,n,k in c["cues"] if c["now"]-t>.68)
   assert c["parity"] and not c["duplicate"]
   assert all(any(r[0]==t and r[4]==target for t,n,target in c["cues"]) for r in c["releases"])
   if mode in ["early","late"]:assert sorted(r[1] for r in c["releases"] if r[3])==sorted(j for j,f,p,t in c["interrupt"] if f>=.5 and p)
   print(mode,clock[0],c['parity'],len(c['cues']),len(events),c['missing'],c['duplicate'],round(c['peak'],3),round(c['rest'],4),c['ground'],round(c['err'],6),c['interrupt'][:1],flush=True)
   with open('dist/archer.jsonl','a') as f:print(json.dumps([clock,mode,c]),file=f)
