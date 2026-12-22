import json,statistics as st,math,sys
from pathlib import Path
def read(name):
 d=json.loads(Path('log',name+'.json').read_text())
 assert not d['errors'] and d['hashes']==['42429a3d044884f69118b745b3d69a30df5f977f3dcd7384c67ae46c9d84c89f','ce0d80e253a1e9b56a35cf18751baae0eef51aafe130ee935e44347dd56d99cb']
 return d
def performance(mode):
 d=read(mode)
 print(mode)
 fields='calls shadowCalls triangles shadowTriangles instances batches infantryBatches materials geometryBytes infantryBytes capacity submit synchronized controllerMs moving swings banners'.split()
 print(' '.join(fields))
 for phase in ('copies','trio','combat','motion'):
  for i in [0,1]:
   q=[r['pair'][i]for r in d['rows']if r['phase']==phase];assert len(q)==(4 if phase in ('motion','combat')else 1)
   print(phase,i,q[0]['frameSize'],*[round(st.median(u[k]for u in q),3)for k in fields],'sync range',*[round(f(u['synchronized']for u in q),2) for f in (min,max)])
   print('followers', [sum(v[5]for v in u['units'][:5]) for u in q])
 for r in d['rows']:
  a,b=r['pair'];assert a['state']==b['state'] and a['banners']==b['banners']
if sys.argv[1]=='perf':
 for m in ('desktop','mobile'):performance(m)
 sys.exit()
d=read('check');rs=d['rows'];assert len(rs)==57 and d['expired']==[0,0]
def pick(k,act='idle'):return next(r for r in rs if r['kind']==k and r['act']==act)
def leaders(r):return sorted([m for m in r['c']['models'] if m.get('profile')],key=lambda m:m['squadId'])
a=[m for r in rs for m in leaders(r)]
print(len(rs),'pair samples',len(a),'Captain submissions',sum(len(r['a']['models'])for r in rs)-len(a),'non-Captain submissions')
for r in rs:assert r['a']['state']==r['c']['state']
for typ in ('vanguard','lancer','archer','knight','healer'):
 s=next(m for m in pick('mira'if typ=='healer'else 'reference')['a']['models']if m['type']==typ and m.get('props'))
 c=next(m for m in leaders(pick('defaults'))if m['type']==typ)
 group=[m for m in a if m['type']==typ]
 ratios=[max(y['size'])/max(x['size']) for x,y in zip(s['props'],c['props'])]
 print(typ,c['profile'],'top',c['parts'][0]['high'],'reference',s['parts'][0]['high'],'weapon ratios',*[round(x,6) for x in ratios], 'min gap',min(p['low']for m in group for p in m['props']),'grip error',max(m['error'] for m in group),'peak cue',max(m['swing'] for m in group))
 assert all(abs(x-1.2075)<1e-5 for x in ratios)
 if typ=='vanguard':assert abs(c['parts'][0]['high']/s['parts'][0]['high']-1.15)<1e-5
 if typ=='archer':assert max(math.dist(m['props'][0]['delta'],c['props'][0]['delta'])for m in group)<1e-5
 if typ=='knight':assert all(abs(m['props'][0]['delta'][2]-.035*.515*1.1*1.2075)<1e-5 for m in group)
 if typ=='vanguard':assert all(math.hypot(*m['props'][0]['delta'])<1e-5 for m in group)
print('max sole error',max(abs(min(m['parts'][i]['low']for i in (1,3))-m['turnHop'])for m in a))
for k in ['defaults','trio','copies']:
 for m in leaders(pick(k)):
  t=m['parts'][0];print(k,m['type'],m['profile'],*[t[x]for x in ('width','mesh','geometry','material','slot')])
for x in ['idle','tint','flash','settle',1.06,1.14]:
 r=pick('defaults',x);print(x,r['c']['mask'],len(r['c']['pools']),[(m['type'],m['parts'][0]['material'])for m in leaders(r)])
seen={}
for name,anchors,parts in d['templates'][1]:
 print(name, [sum(p[i]for p in parts)for i in (1,2,3)])
 for p in parts:seen[p[0]]=p[1:]
print(len(seen),'unique resources',[sum(a)for a in zip(*seen.values())])
print('expired styles',d['expired'])
