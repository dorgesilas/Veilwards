import json,math
from pathlib import Path
p=Path('log')
run=lambda k:json.loads((p/(k+'.json')).read_text())
measure,turn,death,control=map(run,['measure','turn','death','control'])
expected='f4feb3cb8ffe2ac066bff3a5a5a8d5f170a36a15b66c6abf17570bb3e48255e6'
for d,n in [(measure,196),(turn,75),(death,36),(control,5)]:
 assert d['hashes'][1]==expected and len(d['rows'])==n and not d['errors'], (d['hashes'][1],len(d['rows']),d['errors'])
r=measure['rows']
def edge(v,key):
 a,b=[[m for m in v[key]['models'] if m['squadId']==sid] for sid in (0,1)]
 return min(m['x'] for m in b)-max(m['x'] for m in a)
def separation(v,key):
 a,b=[[m for m in v[key]['models'] if m['squadId']==sid] for sid in (0,1)]
 return min(math.hypot(m['x']-n['x'],m['z']-n['z'])for m in a for n in b)
def anchor(v,key):
 groups=[[m for m in v[key]['models'] if m['squadId']==sid] for sid in (0,1)]
 return max(math.hypot(m['x']-g[0]['x'],m['z']-g[0]['z'])for g in groups for m in g)
target_rows=[v for v in r if v['phase']=='retarget']
bounds=[[min(edge(v,k) for v in target_rows),min(separation(v,k) for v in target_rows),max(anchor(v,k) for v in target_rows)]for k in ['a','b','off']]
a,b,o=bounds
rows=r+turn['rows']+death['rows']+control['rows']
bows=[v for row in rows for v in row['b']['bows']]
grip=max(math.dist(v['grip'],v['limb']['anchor'])for v in bows)
floor=min(v['limb']['clear']for v in bows)
nocked=[v for v in bows if 'arrowEnd'in v]
nock=max(min(math.dist(v['arrowEnd'],x)for s in v['strings']for x in s)for v in nocked)
arm=max(math.dist(v['pullHand'],v['arrowEnd'])for v in nocked)
shots=sum(v['release']for v in bows)
ranges=[max(v['limb']['clear']for v in bows),min(v['limb']['scale'][0] for v in bows)]
assert all(not v['release'] for v in nocked)
for scale in [1.06,1.14,1.22]:
 assert abs(max(s[-2] for v in turn['rows'] if v['scale']==scale for s in v['scene'])-math.pi)<1e-5
print('## Measured outcomes\n')
print(f'The two builds matched at {len(rows)} state checkpoints across {sum(v["dt"] for v in rows):,} advanced ticks. At zero draw, the bow’s curved edge pointed forward in every sampled local heading. The {len(bows):,} final mounted bows had a maximum mitt error of {grip:.2e} world units and minimum limb clearance of {floor:.5f}. The {len(nocked)} verified nocks landed on the string within {nock:.2e} units. The nocked prop was absent on the {shots} sampled release records. The largest drawing-mitt center separation among visible nocks was {arm:.5f} units. This is the distance between sample points and includes the mitt volume.\n')
print('Across the stationary target-change frames, the closest adjacent body centers moved farther apart. Some ranks packed slightly closer within their own detachment. Values are world units. Width, depth, per-scale ranges and travel samples are in the summary.\n')
print('| Target-change metric | P06 compact | C01 compact | C01 open |\n|---|---:|---:|---:|')
for i,k in enumerate(['Minimum X gap between inner body centers','Minimum adjacent center distance','Maximum excursion from current leader']):
 print(f'| {k} | {a[i]:.4f} | {b[i]:.4f} | {o[i]:.4f} |')
print('\n## Render counters\n')
print('Matched frames in Chromium with SwiftShader. The revised bow uses the same weapon pools. The straight resting string and hidden idle nocked prop account for fewer submissions. The measured geometry byte change also reflects painted facing buffers. The counters do not measure hardware FPS.\n')
print('| Scene | Calls | Triangles | Visible geometry bytes | Materials | Figurine batches | Imported |\n|---|---:|---:|---:|---:|---:|---:|')
fire=max([v for v in r if v['scale']==1.14 and v['phase']=='fire'],key=lambda v:sum(b['draw']for b in v['b']['bows']))
for label,v in [('Mixed idle',control['rows'][0]),('Mixed march',control['rows'][2]),('Active ranged volley',fire)]:
 out=[]
 for k in ['calls','triangles','geometryBytes','materials','infantryBatches','imported']:
  old,new=[v[x]['r'][k]for x in ['a','b']]
  out.append(f'{old:,} → {new:,}' if old!=new else f'{old:,}')
 print('| '+label+' | '+' | '.join(out)+' |')
print('\n[Sampled counters, clearances and footprint ranges](results.txt)')
