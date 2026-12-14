from pathlib import Path
import json,math,statistics as st
def load(k):
 path=Path(k+'.json')
 if not path.exists():path=Path(k+'/'+k+'.json')
 return json.loads(path.read_text())
def span(vals):
 return [round(v,9)for v in (min(vals),st.median(vals),max(vals))]
def spread(a):return max(a)-min(a)
def both(samples):
 return [(v,samples['after'+k[6:]]) for k,v in samples.items() if k.startswith('before')]
for name in ['steps','poses','film','solo','bench','mixed']:
 d=load(name)
 assert d['sha256']=='14477b4fb80811b376cede867a6a4522a8fe1b7ffd3b535ad15ce7a76a3cf79a'
 assert not d['errors'] and not d['glError']
 rows=both(d['samples'])
 assert len(rows)==d['matched']
 print(name,len(rows))
 for a,b in rows:
  for k in ['coords','instances','infantryBatches','triangles','materials','colors','used','seconds','shadowTriangles']:assert a[k]==b[k],(k,name)
 print('deltas (min/median/max)',{k:span([b[k]-a[k]for a,b in rows]) for k in ['calls','geometryBytes','infantryBytes','programs','batches']})
 if name=='bench':
  for kind in ['idle','army','battle']:
   for ver in ['before','after']:
    ss=[d['samples'][ver+kind+str(i)]for i in range(24)]
    print(kind,ver,{k:span([s[k] for s in ss])for k in ['calls','triangles','materials','instances','infantryBytes','geometryBytes','infantryBatches','batches','shadowCalls','submit','synchronized']})
 if name=='steps':
  for ix in [0,1]:
   path=[r[ix]['matrices'] for r in rows]
   vals=[m for frame in path for m in frame]
   print('x range',spread([r['grip'][0]for r in vals]),'max height error',max(abs(min(f[1]for f in r['feet'])-r['origin'][1])for r in vals),'max grip err',max(r['error']for r in vals))
   print('local tip x range',spread([r['grip'][0]-.584*.515*r['basis'][3]for r in vals]))
   # Track the same contact corner while the same foot stays planted across
   # successive samples. Exclude gait reversals and changes of support vertex.
   motion=[];held=[]
   for a,b in zip(path,path[1:]):
    for m,n in zip(a,b):
     if m['gait']!=n['gait'] or m['gait']not in [0,1]:continue
     for f,g in zip(m['feet'],n['feet']):
      if max(abs(f[1]-m['origin'][1]),abs(g[1]-n['origin'][1]))>1e-5:continue
      if abs(n['angle']-m['angle'])>.002:continue
      if math.sin(m['phase'])*math.sin(n['phase'])<0:continue
      if m['gait']==0 and math.dist(m['origin'],n['origin'])>1e-6:continue
      (motion if m['gait'] else held).append(math.dist(f,g))
   for label,ds in [('stride',motion),('stationary',held)]:print(label,len(ds),span(ds),st.mean(ds))
 if name=='film':
  for phase in ['live','move']:
   group=rows[40:60] if phase=='live' else rows[60:]
   print(phase,'moving cue count',sum(m['swing']>.05 and m['gait']>.05 for _,r in group for m in r['matrices']))
if not Path('cycle.json').exists() and not Path('cycle/cycle.json').exists():quit()
d=load('cycle')
assert d['matched']==900 and not d['errors'] and not d['glError']
print('Matched samples',d['matched'])
for scale in [1.06,1.14,1.22]:
 for kind in ['stand','stride','turn','live','order']:
  frames=[d['samples'][f'{kind}-{scale}-{t}']for t in range(60)]
  assert all(f['unchanged'] and f['scale']==scale for f in frames)
  pairs=[pair for f in frames for pair in zip(f['control'],f['cue'])]
  print(scale,kind,len(pairs),'matrix',max(abs(x-y)for a,b in pairs for x,y in zip(a['basis'],b['basis'])),'rest',max(b['gap'] for _,b in pairs),'socket',max(b['error']for _,b in pairs),'x range',spread([b['grip'][0]for _,b in pairs]),'forward',max(b['grip'][2]-a['grip'][2]for a,b in pairs),'end delta',max(math.dist(a['grip'],b['grip'])for a,b in zip(frames[-1]['control'],frames[-1]['cue'])),'moving positive',sum(b['swing']>.05 and b['gait']>.05 for _,b in pairs),'batch',all(b['batch']for _,b in pairs))
