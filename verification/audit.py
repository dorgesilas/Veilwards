import json
from pathlib import Path
def data(path):
 return json.loads(Path('log/'+path).read_text())
result=json.loads(Path('log/special.log').read_text().splitlines()[2])
def colors(mode,name):
 return next(v for k,v in result[mode]['colors'] if k.endswith('/'+name))
for name in ['mira','acolyte']:
 base=colors('base',name)
 assert base[10:12]==['79508e','f2e8d2']
 assert colors('flash',name)[1]==('ffffff' if name=='mira' else 'f2ebd6') and colors('tint',name)[10:12]!=base[10:12]
 assert colors('reset',name)==base
for mode in ['base','flash','tint','reset']:
 assert colors(mode,'mira')[4:12]==colors(mode,'acolyte')[4:12]
for scene in ['line','march','battle','heal','recovery','reg']:
 key='-stats.json'
 a,b=[data(t+key)[scene] for t in ['c01','c02']]
 for k in ['calls','geometryBytes','triangles','materials','infantryBatches','imported']:assert a[k]==b[k]
 print(scene,*[(k,a[k],b[k]) for k in ['calls','triangles','geometryBytes','materials','infantryBatches']])
assert Path('log/paint.log').read_text().count(': true')==26
import numpy as np
old,new=[data(t+'-sleeve.json') for t in ['c01','c02']]
for arm in ['2','4']:
 p,q=old[arm],new[arm]
 assert set(p)==set(q)=={'index','position','color','normal','region'}
 for k in ['index','position','color','normal']:assert p[k]==q[k]
 assert [11 if x==3 else x for x in q['region']]==p['region']
 xyz=np.array(q['position']).reshape(-1,3)
 areas=[0.,0.]
 for tri in np.array(q['index']).reshape(-1,3):
  slots={q['region'][i] for i in tri}
  assert len(slots)==1
  r=slots.pop()
  if r not in [3,11]:continue
  a,b,c=xyz[tri]
  area=np.linalg.norm(np.cross(b-a,c-a))/2
  # Exact clipped area fraction from the shader's interpolated wrist distance.
  x,y,z=sorted(.55*abs(v[0])-.835*v[1] for v in [a,b,c])
  h=.176
  cream=1 if r==11 or x>=h else 0 if z<=h else (z-h)**2/((z-x)*(z-y)) if h>=y else 1-(h-x)**2/((y-x)*(z-x))
  areas[0]+=area*(1-cream);areas[1]+=area*cream
 print('Mira arm',arm,'purple and cream cloth areas',areas,'cream fraction',areas[1]/sum(areas))
 assert .1<areas[1]/sum(areas)<.4
