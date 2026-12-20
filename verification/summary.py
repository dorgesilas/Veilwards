import json,math
from pathlib import Path
p=Path('log') if Path('log').exists() else Path('.')
read=lambda k:json.loads((p/(k+'.json')).read_text())
expected=['f4feb3cb8ffe2ac066bff3a5a5a8d5f170a36a15b66c6abf17570bb3e48255e6','d40d81fb238d6073ba6b0dec40ade0deb0cd60a6dcb8ad1a6558624af0dc7028']
clear=read('clearance')
one=lambda x,y:abs(x-y)<1e-8
paired=0
for name in ['measure','control','flip','history','photos','clearance']:
 d=read(name);assert d['hashes']==expected and not d['errors'],name
 rows=d['rows']
 print(name,len(rows),'advanced ticks',sum(r.get('dt',0)for r in rows))
 bodies=[(r,body) for r in rows if 'b'in r for body in r['b']['bodies']if 'actual'in body]
 equipment=[(r,w)for r in rows if 'b'in r for w in r['b']['equipment']]
 if bodies:
  if name=='measure':
   # The first positional capture kept the analytical socket relative to the Soldier origin.
   errors=[]
   for r in rows:
    models=[m for m in r['b']['models'] if m['imported']]
    for b,m in zip(r['b']['bodies'],models):
     assert b['type']==m['type']
     expected_socket=[b['socket'][i]+m[k] for i,k in enumerate(['x','y','z'])]
     errors.append(math.dist(b['actual'],expected_socket))
  else:errors=[math.dist(b['actual'],b['socket'])for r,b in bodies]
  assert max(errors)<1e-5
  print('maximum palm-to-socket error',max(errors))
  print('body scales',sorted({round(b['bodyScale'],4) for r,b in bodies}))
 if equipment:
  print('equipment factors',sorted({round(w['factor'],4) for r,w in equipment}))
  assert min(w['min']for r,w in equipment)>0
  for r,w in equipment:
   assert one(w['factor'],r['scale']*1.1)
  print('minimum equipment clearance',min(w['min']for r,w in equipment))
 if name in ['measure','control','flip']:
  paired+=len(rows)
  for r in rows:
   assert r['a']['models']==r['b']['models'],r['phase']
   for a,b in zip(r['a']['bows'],r['b']['bows']):
    want=.515*.85*1.1*r['scale']
    assert all(one(x,want) for x in b['limb']['scale'])
    assert math.dist(b['grip'],b['limb']['anchor'])<1e-5
    assert a['release']==b['release']
 print()
print('matched checkpoints',paired)
for r in clear['rows']:
 if r['label']!='rest':continue
 scale=r['scale']
 print('standby scale',scale)
 for t in ['vanguard','lancer','archer','knight','healer']:
  w=[w for w in r['b']['equipment']if w['type']==t]
  print(t,min(v['min']for v in w))
  shield=[a for a in w if a['region'] in ('outer','inner')]
  for v in shield:
   assert one(v['center'][2]-v['pivot'][2],(.035 if v['region']=='outer' else .105)*1.10*scale)
  if t=='vanguard':
   assert any(math.dist(v['center'],v['pivot'])<1e-8 for v in w)
  if t=='healer':
   shaft=next(v for v in w if v['region']=='handle')
   assert one(shaft['scale'][1],1.34*1.10*scale)
   assert one(shaft['center'][1]-shaft['pivot'][1],.18*1.10*scale)
print('shield, sword and staff pivot offsets passed')
rows=read('control')['rows']
for r in rows:
 print('counters',r['phase'],*[[r[key]['r'][v]for v in ['calls','triangles','geometryBytes','materials','infantryBatches','imported']]for key in ['a','b']])
def local_yaw(b):
 d=[b['limb']['edge'][i]-b['limb']['anchor'][i] for i in range(3)]
 return math.atan2(-d[2],d[0])-b['heading']
angle=lambda v:math.atan2(math.sin(v),math.cos(v))
rows=read('flip')['rows']
for r in rows:
 for a,b in zip(r['a']['bows'],r['b']['bows']):
  assert abs(angle(local_yaw(a)-local_yaw(b)))<1e-6
print('maximum wrapped local yaw step in degrees',max(abs(angle(local_yaw(v)-local_yaw(w))) for r,s in zip(rows,rows[1:])for v,w in zip(r['b']['bows'],s['b']['bows']))*180/math.pi)

for r in read('control')['rows']:
 a=[x for x in r['a']['other']if x[0]=='sword']
 b=[x for x in r['b']['other']if x[0]=='sword']
 assert len(a)==len(b)
 def basis(x):
  cols=[x[1:4],x[5:8],x[9:12]]
  return [[v/math.hypot(*c)for v in c]for c in cols]
 for x,y in zip(a,b):
  assert all(abs(v-w)<1e-6 for c,d in zip(basis(x),basis(y)) for v,w in zip(c,d))
print('Vanguard submitted sword rotation matched in mixed controls')
