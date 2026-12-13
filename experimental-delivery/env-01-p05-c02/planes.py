"""python planes.py <C01 kit.js> <C02 kit.js> (Node, numpy, shapely)"""
import json,sys,subprocess,collections
import numpy as np
from shapely import Polygon
def load(name):
 js="""const k=require('vm').runInNewContext(require('fs').readFileSync(process.argv[1],'utf8')+';fieldKit()');console.log(JSON.stringify(k.catalog,(key,v)=>ArrayBuffer.isView(v)?Array.from(v):v))"""
 return json.loads(subprocess.check_output(['node','-e',js,name]))
def planes(item):
 v=np.array(item['v']).reshape((-1,3,3))
 normals=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0])
 normals/=np.linalg.norm(normals,axis=1)[:,None]
 seen=collections.defaultdict(list)
 hits=collections.Counter()
 for triangle,n,ink in zip(v,normals,item['ink']):
  # Co-oriented only. Opposite-facing contact planes are not competing skins.
  axis=np.argmax(np.abs(n))
  if n[1]<-.9999:continue
  plane=tuple(np.round([*n,n@triangle[0]],5))
  projected=Polygon(np.delete(triangle,axis,1))
  for other,p in seen[plane]:
   if ink==other or not p.intersects(projected):continue
   area=p.intersection(projected).area
   if area>1e-7:hits[str(tuple(map(float,plane)))]+=area/abs(n[axis])
  seen[plane].append((ink,projected))
 return {k:round(v,7) for k,v in hits.items()}
a,b=map(load,sys.argv[1:])
assert a.keys()==b.keys()
report={}
for name in a:
 assert a[name]['ports']==b[name]['ports']
 for level,t in a[name]['tiers'].items():
  u=b[name]['tiers'][level]
  def bounds(x):
   v=np.array(x['v']).reshape((-1,3))
   return np.stack((v.min(axis=0),v.max(axis=0)))
  assert np.allclose(bounds(t),bounds(u),atol=1e-7),name
  first,second=planes(t),planes(u)
  if first or second:report[name+' '+level]=[first,second]
print(json.dumps(report,indent=1))
