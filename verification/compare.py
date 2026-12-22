import json,csv,statistics as st
from pathlib import Path
from math import dist
rows=list(csv.DictReader(open('log/peaks.csv')))
for kind in ['straight','hz30','uneven','short','long','diagonal','repeat','slope','interrupt','pursuit']:
 for window in (['transition','old','full'] if kind in ['straight','hz30','uneven']else ['full']):
  for tag in ('c01','c02'):
   q=[r for r in rows if r['case']==kind and r['version']==tag and r['window']==window]
   def peak(*keys):
    a=max((r for r in q if r['marker'] in keys),key=lambda r:float(r['peak']))
    return f"{float(a['peak']):.5f}/{float(a['peakPixels']):.2f}@{a['role'][:2]}{a['peakTick']}"
   print(kind,window,tag,peak('root'),peak('torso'),peak('head'),peak('left','right'),peak('grip'),peak('tip'),peak('peer'),peak('banner'))
d=json.load(open('log/parity.json'))
print('parity hashes',d['hashes'])
for r in d['rows']:
 if r['pose']!=1:continue
 a,b,f=r['captures']
 print('scale',r['scale'])
 for m in f:
  if m.get('slot') not in [0,None]:continue
  print(m['squadId'],m['type'],m.get('profile','ordinary'),round(m['head'],6),m['parts'][0]['hash'],m['parts'][1]['hash'],[round(x,6)for x in m['props'][0]['size']])
  if m.get('profile') and r['scale']==1:
   u=next(p for p in (b if m['type']=='healer' else a) if p['type']==m['type']and p.get('props'))
   for x,y in zip(m['props'],u['props'],strict=True):
    assert all(abs(i/j-1.2075)<.00001 for i,j in zip(x['size'],y['size']) if j>1e-8)
print('boots',f[0]['boots'][0]['size'],[u['pivot']for u in f[0]['boots']])
