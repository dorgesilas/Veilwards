from pathlib import Path
from statistics import median
from itertools import combinations
from math import dist
import json,hashlib
def read(name):return json.loads(Path(name+'.json').read_text())
def metrics(d,keys):
 rows=[d['samples'][x] for x in keys]
 mins=[[],[],[]]
 for r in rows:
  for a,b in combinations(r['coords'],2):
   i=2 if a[0]!=b[0] else 0 if a[1] and b[1] else 1
   mins[i].append(dist(a[3:5],b[3:5]))
 return [round(min(t),4) for t in mins]+[sum(x<.3 for x in t) for t in mins]
def compare(d,keys):
 keys=list(keys)
 shift=max(dist(a[3:5],b[3:5]) for k in keys for a,b in zip(d['samples']['before'+k]['coords'],d['samples']['after'+k]['coords']))
 print(len(keys),'pairs, maximum shift',round(shift,5))
 for v in ['before','after']:
  names=[v+k for k in keys]
  print(v,metrics(d,names))
  for stat in ('calls','triangles','shadowCalls','shadowTriangles','infantryBytes','infantryBatches','submit','synchronized'):
   vals=[d['samples'][x][stat] for x in names]
   print(stat, 'min/median/max',*[round(f(vals),3) for f in (min,median,max)])
for name in ['bench','film','gallery']:
 if not Path(name+'.json').is_file():continue
 d=read(name)
 print(name,d['matched'],d['errors'],d['glError'])
 if name=='bench':
  for case in ['idle','army','battle']:
   print(case);compare(d,(case+str(i) for i in range(24)))
 if name=='film':
  for case,i,j in [('idle',0,6),('march',6,40),('turn',40,73),('regroup',73,106)]:
   print(case);compare(d,('%03d'%t for t in range(i,j)))
 if name=='gallery':
  for case in ['idle','march','turn','regroup','settled','combat']:print(case);compare(d,['vanguard-'+case])
  assert all(r['calls']==d['samples']['after'+k[6:]]['calls'] for k,r in d['samples'].items() if k.startswith('before'))
if Path('stability.json').is_file():
 rows=read('stability')['frames']
 print('sword',len(rows),max(r['after']['worst'] for r in rows))
 for scale in [1.06,1.14,1.22]:
  for field in ['grip','tip']:
   values=[r['after'][field][0] for r in rows if r['scale']==scale and r['after']['swing']==0]
   print(scale,field,len(values),max(values)-min(values))
