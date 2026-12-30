import json
from pathlib import Path
D=Path(__file__).parent
r=list(map(json.loads,(D/'stress.jsonl').open()))
assert len(r)==48
print('| Build | Pairs | Mode | First median / p95 ms | Reverse median / p95 ms | Calls | Triangles | Allocation MiB |')
print('|---|---:|---|---:|---:|---:|---:|---:|')
for i in r[32:]:
 a,b=[j for j in r[:32] if all(i[k]==j[k] for k in ['tag','mounts','mode'])]
 assert a['tris']==b['tris'] and a['calls']==b['calls']
 print('|',i['tag'],'|',i['mounts'],'|',i['mode'],'|',*['%.2f / %.2f |'%tuple(f['cpu']) for f in [a,b]],a['calls'][0],'|',a['tris'][0],'|',round(i['allocated']/2**20,1),'|')
print('\nSoftware raster samples are separate from update and submission. Three frames per run make p95 the maximum. Active counts are member samples every five updates, including warmup.\n')
print('| Build | Pairs | Mode | First median / p95 ms | Reverse median / p95 ms | Active samples | Arrows peak | Concurrent rising and falling lines |')
print('|---|---:|---|---:|---:|---:|---:|---:|')
for i in r[32:]:
 a,b=[j for j in r[:32] if all(i[k]==j[k] for k in ['tag','mounts','mode'])]
 print('|',i['tag'],'|',i['mounts'],'|',i['mode'],'|',*['%.2f / %.2f |'%tuple(f['frame']) for f in [a,b]],a['steps'],'|',a['arrows'],'|',a['simul'],'|')
