"""Compare like-for-like submitted geometry and medians. Never interpret readback as device FPS."""
import json,statistics
from pathlib import Path
data=json.loads(Path('evidence/P-VIS-03-P02-C04/performance.json').read_text())
print(data['browser'],data['gpu'],data['dpr'])
for key,p in data.items():
    if key in ['browser','gpu','dpr']:continue
    old,new=p['before'],p['after']
    assert len(old)==len(new)==12
    assert all(a[6:]==b[6:] for a,b in zip(old,new))
    calls=[b[3]-a[3] for a,b in zip(old,new)]
    triangles=[b[4]-a[4] for a,b in zip(old,new)]
    def m(rows,k):return round(statistics.median(row[k] for row in rows),2)
    print(key,'submit',m(old,1),m(new,1),'readback total',m(old,2),m(new,2),
          'call delta',min(calls),max(calls),'triangle delta',min(triangles),max(triangles))
