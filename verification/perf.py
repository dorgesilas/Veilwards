import json,statistics as st,math,sys
from pathlib import Path
def read(name):
 d=json.loads(Path('log',name+'.json').read_text())
 assert not d['errors'] and d['hashes']==['918af10dc24a2426c61e72155ad79a185602744518193d7cc3c5e73f3df51f89','fcf4263856ff0a3d81c061e3c0d1a1a56e0a343a809c273f73c3a97cb2368bfd']
 return d
def performance(mode):
 d=read(mode)
 print(mode)
 fields='calls shadowCalls triangles shadowTriangles instances batches infantryBatches materials geometryBytes infantryBytes capacity submit synchronized controllerMs moving swings banners'.split()
 print(' '.join(fields))
 for phase in ('copies','trio','combat','motion'):
  for i in [0,1]:
   q=[r['pair'][i]for r in d['rows']if r['phase']==phase];assert len(q)==(4 if phase in ('motion','combat')else 1)
   print(phase,i,q[0]['frameSize'],*[round(st.median(u[k]for u in q),3)for k in fields],'sync range',*[round(f(u['synchronized']for u in q),2) for f in (min,max)])
   print('followers', [sum(v[5]for v in u['units'][:5]) for u in q])
 for r in d['rows']:
  a,b=r['pair'];assert a['state']==b['state'] and a['banners']==b['banners']
if sys.argv[1]=='perf':
 for m in ('desktop','mobile'):performance(m)
 sys.exit()
