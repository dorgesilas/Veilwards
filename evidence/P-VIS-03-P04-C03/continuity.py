import gzip,math,json
from pathlib import Path
D=Path(__file__).parent
def sub(a,b):return [u-v for u,v in zip(a,b)]
for tag in ('P04-C02','P04-C03'):
 prev={}
 peak={}
 for r in map(json.loads,gzip.open(D/(tag+'-points.gz'))):
  for j,a in enumerate(r['arms']):
   axis=sub(a['c'],a['a'])
   arm=sub(a['b'],a['a'])
   projection=sum(i*k for i,k in zip(axis,arm))/sum(i*i for i in axis)
   pole=sub(arm,[i*projection for i in axis])
   pole=[v/math.hypot(*pole) for v in pole]
   key=(r['pass'],j)
   delta=math.degrees(2*math.asin(math.dist(pole,prev.get(key,pole))/2))
   prev[key]=pole
   role=r['role']
   peak[role]=max(peak.get(role,(0,)),(round(delta,4),r['pass'],round(r['t'],3),j))
 print(tag,'max bend direction step (degrees, pass, time, arm)',peak)
