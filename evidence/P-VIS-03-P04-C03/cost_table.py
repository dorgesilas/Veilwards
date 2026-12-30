import json
from pathlib import Path
D=Path(__file__).parent
r=list(map(json.loads,(D/'stress.jsonl').open()))
assert len(r)==36
print('| Build | Pairs | Mode | First median / p95 ms | Reverse median / p95 ms | Calls | Triangles | Allocation MiB |')
print('|---|---:|---|---:|---:|---:|---:|---:|')
for i in r[24:]:
 a,b=[j for j in r[:24] if all(i[k]==j[k] for k in ['tag','mounts','mode'])]
 assert a['tris']==b['tris'] and a['calls']==b['calls']
 print('|',i['tag'],'|',i['mounts'],'|',i['mode'],'|',*['%.2f / %.2f |'%tuple(f['cpu']) for f in [a,b]],a['calls'][0],'|',a['tris'][0],'|',round(i['allocated']/2**20,1),'|')
