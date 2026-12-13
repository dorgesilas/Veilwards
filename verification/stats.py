from pathlib import Path
from statistics import median
import json,hashlib
def read(name):
 return json.loads(Path(name+'.json').read_text())
for name in ['bench','gallery','film','history','stability','review','standalone','measure']:
 if not Path(name+'.json').exists():continue
 d=read(name)
 print(name,d['sha256'],d.get('matched'),d.get('glError'),d.get('errors',d.get('err')))
 assert d['sha256']==('ddd715ecbcb111537a0bdeaab9d76c42a9d4bedd2803b0831cdd0b3dfb178bb4' if name=='history' else '12bc78e8bec9f25b4b5a447ccec46df09994432762cd0c7008d7a0f0ac484e01')
 if name=='bench':
  for case in ['idle','army','battle']:
   for phase in ['before','after']:
    rows=[d['samples'][phase+case+str(i)]for i in range(24)]
    print(case,phase)
    for key in ['calls','triangles','shadowCalls','shadowTriangles','infantryBatches','infantryBytes','geometryBytes','imported','submit','synchronized']:
     vals=[x[key]for x in rows]
     print(key,*[round(f(vals),3)for f in [min,median,max]])
 if name=='gallery':
  for k in ['kit-front','palette','override','matte']:
   for p in ['before','after']:
    s=d['samples'][p+k]
    print(p+k,sorted(set(tuple(x[1][7:])for x in s['colors'])),s['infantryBytes'])
  a=d['samples']['afterkit-front']['colors'][0][1]
  assert a[7:]==['91a6b2','899eaa','9aaeb8']
  for p in ['before','after']:
   assert any(pal[7]=='3354d9' for _,pal in d['samples'][p+'override']['colors'])
 if name=='stability':
  rows=d['frames']
  print('sword',len(rows),max(r['after']['worst'] for r in rows))
  for scale in [1.06,1.14,1.22]:
   for field in ['grip','tip']:
    values=[r['after'][field][0] for r in rows if r['scale']==scale and r['after']['swing']==0]
    print(scale,field,len(values),max(values)-min(values))
 if name=='review':
  print(len(d['samples']),len(d['terrain']),max(x['feet']['worst'] for x in d['terrain']),d['sockets'],d['marchFeet'])
 if name=='standalone':print(len(d['events']),d['resources'])
 if name=='history':
  g=read('gallery')
  for k,v in d['samples'].items():
   for key in ['coords','infantryBytes','instances','calls','triangles','colors']:
    assert v[key]==g['samples'][k][key],(k,key)
  print('Historical draw and position parity',len(d['samples']))
