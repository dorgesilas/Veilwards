from pathlib import Path
import json,hashlib,statistics
from PIL import Image,ImageChops
root=Path(__file__).resolve().parents[1]
logs=root/'verification/log'
def read(name):return json.loads((logs/(name+'.json')).read_text())
def median(rows,key):return statistics.median(row[key] for row in rows)
p=read('p01-poses')
c=read('c01-poses')
assert read('c01')==read('p01')
for key in c:
 if not isinstance(c[key],dict):continue
 assert c[key]['bodyRatio']>1 and c[key]['hoofMin']>-.000001
 if 'bounds' in c[key]:
  for axis in (0,2):
   def span(scene):
    lo,hi=scene[key]['bounds']
    return hi[axis]-lo[axis]
   assert span(c)<=span(p)+1e-6,(key,axis)
print('PASS no wider or deeper sampled envelopes',len(read('c01')),'native hash matches')
rows=0
for f in sorted((root/'out/log').glob('candidate-*.jsonl')):
 b=f.read_bytes()
 assert b==(root.parent/'closure/out/log'/f.name.replace('candidate','c02')).read_bytes()
 rows+=len(b.splitlines())
 print('MATCH',f.name,hashlib.sha256(b).hexdigest())
assert rows==2853
names=sorted((root/'views').glob('before-*.png'))
assert len(names)==27
for view in names:
 a=Image.open(view).convert('RGB')
 b=Image.open(view.with_name(view.name.replace('before-','after-'))).convert('RGB')
 assert a.size==b.size
 diff=ImageChops.difference(a,b)
 assert diff.getbbox()
 print(view.stem,a.size,diff.getbbox())
def stamps(name):return [line.split()[0::3] for line in (logs/name).read_text().splitlines()]
assert stamps('before.log')==stamps('final-views.log')
for build in ('p01','c01'):
 print(build,'pose ms / 48',statistics.median(read(build+'-poses')['cpu48']))
perf=read('perf')
assert len(perf)==8
for old,new in zip(perf[:4],perf[4:]):
 assert old['kind']==new['kind'] and old['live']==new['live']
 for a,b in zip(old['frames'],new['frames']):
  for key in ['seconds','moving','swings','frameSize','calls','batches','materials','shadowCalls']:
   assert a[key]==b[key],(key,a[key],b[key])
  assert b['geometryBytes']<a['geometryBytes'] and b['triangles']<a['triangles']
 for sample in (old,new):
  keys='calls triangles batches materials geometryBytes capacity shadowCalls shadowTriangles updateMs submit synchronized shadowTime'.split()
  print('|',sample['build'],sample['kind'],'|',' | '.join('%g'%round(median(sample['frames'],k),3) for k in keys),'|')
