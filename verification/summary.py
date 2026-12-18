import json,math,statistics as st
from pathlib import Path
p=Path('log') if Path('log').exists() else Path('.')
rows=json.loads((p/'measure.json').read_text())['rows']
def envelope(r,key):
 a,b=[[(m['x'],m['z'])for m in r[key]['models']if m['squadId']==sid]for sid in (0,1)]
 g=min(x for x,z in b)-max(x for x,z in a)
 nearest=min(math.dist(x,y)for x in a for y in b)
 widths=[max(x for x,z in group)-min(x for x,z in group)for group in (a,b)]
 depths=[max(z for x,z in group)-min(z for x,z in group)for group in (a,b)]
 excursion=max(math.dist(m,group[0])for group in (a,b) for m in group)
 internal=min(math.dist(x,y)for group in (a,b)for i,x in enumerate(group)for y in group[i+1:])
 return (g,nearest,*widths,*depths,excursion,internal)
for scale in [1.06,1.14,1.22]:
 group=[r for r in rows if r['scale']==scale]
 for phase in ['idle','fire','retarget','settle','march','turn']:
  a=[r for r in group if r['phase']==phase]
  if not a:continue
  print(scale,phase,len(a))
  for key in ['a','b','off']:
   data=list(zip(*(envelope(r,key)for r in a)))
   print(key,[(round(min(v),4),round(max(v),4))for v in data])
 if not group:continue
 for key in ['a','b','off']:
  b=[b for x in group for b in x[key]['bows']]
  if not b:continue
  print(key,'bow samples',len(b),'scale',b[0]['limb']['scale'],
   'tip-to-string',max(max(min(math.dist(endpoint,x)for string in v['strings']for x in string)for endpoint in [v['limb']['top'],v['limb']['back']])for v in b),
   'min floor',min(v['limb']['clear'] for v in b),
   'max grip',max(math.dist(v['limb']['anchor'],v['grip'])for v in b),
   'release frames',sum(v['release']for v in b))
print('sampled matching checkpoints',len(rows),'advanced ticks per scale',sum(r['dt']for r in rows))
for name in ['measure','control','death','turn','photos']:
 d=json.loads((p/(name+'.json')).read_text())
 assert d['hashes']==['97d305cde015566babc19ef8a32edad4c0601d6b12190e0bc3de2e8c2cbab6b9','f4feb3cb8ffe2ac066bff3a5a5a8d5f170a36a15b66c6abf17570bb3e48255e6']
 assert not d['errors']
 rr=d['rows']
 print(name,'matched samples',len(rr),'ticks advanced',sum(v['dt'] for v in rr))
 bows=[v for r in rr for v in r['b']['bows']]
 nocked=[v for v in bows if 'arrowEnd'in v]
 if bows:
  print('rendered bows',len(bows),'launch cues',sum(v['release']for v in bows),'nocked',len(nocked))
  print('maximum draw-hand nock separation',max((math.dist(v['pullHand'],v['arrowEnd'])for v in nocked),default=0))
  print('maximum full draw (>=.75) hand separation',max((math.dist(v['pullHand'],v['arrowEnd'])for v in nocked if v['draw']>=.75),default=0))
  print('max string join error',max((min(math.dist(v['arrowEnd'],x)for s in v['strings']for x in s)for v in nocked),default=0))
 if name=='death':
  print('target HP transitions',[r['targets']for i,r in enumerate(rr) if not i or r['targets']!=rr[i-1]['targets']])
 if name=='control':
  for r in rr:
   assert r['a']['other']==r['b']['other']
   def counters(f):
    return [f['r'][k] for k in ['calls','triangles','geometryBytes','materials','infantryBatches','imported']]
   print(r['phase'],counters(r['a']),counters(r['b']),len(r['b']['other']))
   if r['k']=='mixed' and r['phase']=='combat':
    for kind in ['vanguard','lancer','knight']:
     a,b=[[m for m in r['b']['models'] if m['squadId']==s[0]] for s in r['scene'] if s[1]==kind]
     print(kind,'minimum adjacent center separation',min(math.hypot(m['x']-n['x'],m['z']-n['z'])for m in a for n in b))
 if name=='measure':
  moving=[r for r in rr if r['phase'] in ['turn','march']]
  print('March and turn peak velocity',max(s[-1]for r in moving for s in r['scene']))
  print('March and turn headings', sorted({round(s[-2],3)for r in moving for s in r['scene']}))
  stationary=[r for r in rr if r['phase'] in ['idle','fire','retarget','recover','settle']]
  print('minimum stationary internal distance',*[min(envelope(r,k)[-1]for r in stationary)for k in ['a','b','off']])
  print('overall max anchor excursion',*[max(envelope(r,k)[-2]for r in rr)for k in ['a','b','off']])
a=[r for r in rows if r['scale']==1.14 and r['phase']=='fire']
if a:
 active=max(a,key=lambda r:sum(v['draw']for v in r['b']['bows']))
 for key in ['a','b','off']:
  print('114% active volley',key,active[key]['r']['seconds'],[active[key]['r'][k]for k in ['calls','triangles','geometryBytes','materials','infantryBatches','imported']])
for scale in [1.06,1.14,1.22]:
 r=[v for v in rows if v['scale']==scale]
 peak=0
 for old,new in zip(r,r[1:]):
  aa,bb=old['a']['models'],old['b']['models']
  cc,dd=new['a']['models'],new['b']['models']
  if len(aa)==len(cc) and old['phase']==new['phase']:
   peak=max(peak,max(math.hypot((b['x']-a['x'])-(d['x']-c['x']),(b['z']-a['z'])-(d['z']-c['z'])) for a,b,c,d in zip(aa,bb,cc,dd)))
 print(scale,'peak change in added offset per sampled interval',peak)
for name in ['measure','turn','death']:
 d=json.loads((p/(name+'.json')).read_text())
 count=0
 for row in d['rows']:
  for v in row['b']['models']:
   if v['type']=='archer' and v['imported']:
    a=min(row['b']['occ'],key=lambda pt:math.hypot(pt[0]-v['x'],pt[2]-v['z']))
    assert math.hypot(a[0]-v['x'],a[2]-v['z'])<1e-8
    assert abs(a[1]-(v['y']+.43+v['turnHop']))<1e-8
    count+=1
 print(name,'fixed-footprint occlusion samples matched',count)
