from pathlib import Path
import json
d=Path(__file__).parent
a=list(map(json.loads,(d/'repeat.jsonl').open()))
assert len(a)==24
print('| Build | Pairs | Mode | Forward median / p95 ms | Reverse median / p95 ms |')
print('|---|---|---|---|---|')
for x in a[:12]:
 y,=[r for r in a[12:] if all(x[k]==r[k] for k in ['mode','tag','mounts'])]
 print('|',x['tag'],'|',x['mounts'],'|',x['mode'],'|',*['%.2f / %.2f |'%tuple(r['cpu']) for r in [x,y]])
