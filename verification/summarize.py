import json,statistics as st,math
from pathlib import Path
root=Path('log') if Path('log').exists() else Path('.')
load=lambda k:json.loads((root/(k+'.json')).read_text())
assert load('spacing')['sha256']=='72c9e955cae22fada4c85e9f7692bc35bb2f72de430444e0f356bf1cf1e5f8e7'
for k in ['gallery','movie','live','cost','kit','damage','steps','cycle','angles']:
 d=load(k);assert not d['errors'] and d['sha256']=='72c9e955cae22fada4c85e9f7692bc35bb2f72de430444e0f356bf1cf1e5f8e7' and d['build']['commit']=='1e7342aee7bcb9b93daad144d49bd82304a6b1d9' and not d['build']['dirty']
 print(k,len(d.get('samples',d.get('runs'))))
for key,row in load('historical')['samples'].items():
 assert load('gallery')['samples'][key.replace('pinned-','c01-')]['hash']==row['hash']
 print(key,row['hash'],'matched')
groups=load('cycle')['samples']
for s in [1.06,1.14,1.22]:
 for k in ['stand','stride','turn','live','order']:
  frames=[groups[f'{k}-{s}-{i}']for i in range(60)]
  pairs=[p for f in frames for p in zip(f['cue'],f['control'])]
  assert all(f['unchanged'] for f in frames)
  print(s,k,len(pairs),'basis',max(abs(x-y)for a,b in pairs for x,y in zip(a['basis'],b['basis'])),'rest',max(a['gap']for a,b in pairs),'grip',max(a['error'] for a,b in pairs),'travel',max(a['grip'][2]-b['grip'][2]for a,b in pairs),'return',max(math.dist(a['grip'],b['grip'])for a,b in zip(frames[-1]['cue'],frames[-1]['control'])))
for name in ['before','after']:
 path=[r['matrices'] for k,r in load('steps')['samples'].items()if k.startswith(name)]
 spread=lambda x:max(x)-min(x)
 print(name,'lateral',spread([a['grip'][0] for fr in path for a in fr]),'tip',spread([a['grip'][0]-.584*.515*a['basis'][3]for fr in path for a in fr]))
for k in ['live','damage']:
 rows=load(k)['runs'];print(k,len(rows),'matching ticks',sum(a['n'] for a in rows))
 for a in rows:
  assert a['states'][0]==a['states'][1] and a['traces'][0]==a['traces'][1]
  assert a['p05']['roster']==a['c01']['roster'] and a['p05']['enemies']==a['c01']['enemies']
  if k=='damage' and a['n']==85:assert max(a['p05']['enemies'])==0
  if a.get('cmd')=='damage':assert a['p05']['r']['imported']==12
  if a.get('cmd')=='heal':assert a['p05']['r']['imported']==24
 for scale in [1.06,1.14,1.22]:
  cases=[a['p05']for a in rows if a['scale']==scale]
  bows=[b for r in cases for b in r['rec']['bows']];feet=[f for r in cases for f in r['rec']['ground']]
  print(scale,len(bows),'max bow gap',max(b[0] for b in bows),'max draw',max(b[1]for b in bows),'ground',len(feet),max(f[1]for f in feet),'cloth minus crown',min(dict(r['cloth'])[i]-y for r in cases for i,t,y in r['rec']['tops'] if t=='vanguard'))
for a in load('kit')['runs']:
 c,p=a['c01'],a['p05'];assert len(c['rec']['people'])==len(p['rec']['people'])
 for i,j in zip(c['rec']['people'],p['rec']['people']):
  assert i[:-1]==j[:-1]
  if i!=j:assert i[:4]==['archer','regiment',False,True]
 if a['key']=='allies':continue
 lookup=lambda r:{k.split('/')[1]:(b[0][0],colors)for k,b,colors in r['styles']if '/regiment/' in k}
 old,new=lookup(c),lookup(p)
 assert old['lancer']==new['lancer']
 assert old['vanguard'][1]==new['vanguard'][1]
 ids=[new[k][0]for k in ('vanguard','lancer','archer')]
 assert len(set(ids))==(1 if a['key'] in ('off','brim') else 2 if a['key']=='forced' else 3)
 print('kit',a['key'],ids,'uniform / face / metal',*[new['archer'][1][j]for j in [1,4,7]])
print('cost fields: calls triangles materials instances geometryBytes infantryBytes infantryBatches imported cacheBytes rendererGeometries submitMS syncMS')
for kind in ['mixed','parade','volley','army','battle','show','crowd']:
 rows=[a for a in load('cost')['runs'] if a['i']>=0 and a['kind']==kind]
 for k in ['c01','p05']:
  rr=[a[k] for a in rows]
  def fmt(v):
   if min(v)==max(v):return v[0]
   return f'{min(v)}..{max(v)}'
  print(kind,k,*[fmt([r['r'][key] for r in rr])for key in ['calls','triangles','materials','instances','geometryBytes','infantryBytes','infantryBatches','imported']],fmt([r['cache']['bytes']for r in rr]),fmt([r['cache']['renderer']for r in rr]),*[round(st.median(r['r'][key]for r in rr),2)for key in ['submit','synchronized']])
  assert len({r['cache']['bytes']for r in rr})==1
 print('delta calls',fmt([a['p05']['r']['calls']-a['c01']['r']['calls']for a in rows]))
for s in [1.06,1.14,1.22]:
 rows=[r for r in load('spacing')['runs'] if r['scale']==s]
 for k in ('banners','equipment'):
  print('AABB',s,k,len(rows),min(r[k]['vertical'] for r in rows),min(r[k]['min']for r in rows),sum(r[k]['world']for r in rows),sum(r[k]['screen']for r in rows),sum(r[k]['hits']for r in rows))
