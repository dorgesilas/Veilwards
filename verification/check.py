from pathlib import Path
import json
def read(directory,name):return json.loads(Path(directory,name+'.json').read_text())
for case in ['straight','reg']:
 a,b=[read(d,'van-'+case)for d in ('log','final/log')]
 assert len(a)==len(b)
 for x,y in zip(a,b):
  assert x['state']==y['state']
  for p,q in zip(x['leaders'],y['leaders']):
   if case=='reg':
    assert p==q
   else:
    for k in ('banner','pole','fabric','marks','anchor','gait','phase','feet','weapon'):
     if k=='marks':
      assert {i:v for i,v in p[k].items()if i!='head'}=={i:v for i,v in q[k].items()if i!='head'}
     else:assert p[k]==q[k],(case,x['i'],k)
  if 'models' in x:
   for c,d in zip(x['models'],y['models']):
    assert c.get('props')==d.get('props')
    for j,(p,q) in enumerate(zip(c['parts'],d['parts'])):
     assert p['matrix']==q['matrix']
     assert (p['hash']!=q['hash'])==(c.get('profile')=='standard' and c['type']=='vanguard' and j==0)
 print(case,len(a),'matched')
