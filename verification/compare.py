import json,math
from pathlib import Path
def read(name):
 for line in open('log/'+name+'.jsonl'):yield json.loads(line)
def scale(m,index):
 return math.hypot(*m[index:index+3])
def center(m,y):
 return [m[12+i]+m[4+i]*y for i in range(3)]
def kael(row):return next(m for m in row[4] if m[0]==1 and m[1]==None)
for scene in ['battle','walk']:
 heal=[];tip=rad=staff=grip=0
 for index,(a,b) in enumerate(zip(read('old-'+scene),read('mi-'+scene))):
  assert a[:4]==b[:4],(scene,index,[a[i]==b[i] for i in range(4)])
  assert len(a[4])==len(b[4])
  if b[2][4][1]==2:heal.append([index,b[2][3][0]])
  for p,q in zip(a[4],b[4]):
   assert p[:10]==q[:10] and p[11]==q[11] and p[15]==q[15]
   assert p[10][1::2]==q[10][1::2]
   if q[2]=='healer':
    assert p[10][0]!=q[10][0]
    assert p[12]==q[12]
    if q[1] is None:
     staff=max(staff,math.dist(center(q[16][0][2],.545),q[12]))
     assert len(q[16])==2
    else:assert p[16]==q[16]
   elif q[2]=='lancer' and q[1] is None:
    assert p[10]==q[10]
    for j,(old,new) in enumerate(zip(p[16],q[16])):
     for axis in [0,4,8]:
      factor=.67 if j<2 and axis!=4 else 1
      rad=max(rad,abs(scale(new[2],axis)/scale(old[2],axis)-factor))
    if p[14]==q[14]:
     assert p[12]==q[12]
     assert p[16][2:]==q[16][2:]
   else:assert p[:17]==q[:17],(index,p[:3])
   grip=max(grip,q[13])
 print(scene,index+1,'equal state, HP, flags, roots, body, gait, boots, unaffected weapons. Heal tick and patient HP',heal,'staff',staff,'grip',grip,'ratio error',rad)
 assert index+1==(430 if scene=='battle' else 340)
 assert max(rad,staff,grip)<1e-5
for key in ['old-battle','mi-battle','mi-uneven','mi-high','mi-slope','mi-block','mi-ridge']:
 strokes=[];last=0;lock=None;gap=0;ground=1;delta=0;prev=0;transitions=[]
 for row in read(key):
  i=row[0];m=kael(row)
  if m[15]>.05 and last<=.05:strokes.append((i,row[3][1][1],round(m[14],3),m[17]))
  last=m[15]
  if m[18] and lock!=None:assert lock==m[17]
  lock=m[17] if m[18] else None
  if m[17]!=None and (not transitions or transitions[-1][1]!=m[17]):transitions.append((i,m[17]))
  delta=max(delta,abs(prev-m[14]));prev=m[14]
  matrix=m[16][0][2]
  ground=min(ground,m[16][0][1])
  butt=center(matrix,-.5)
  gap=max(gap,math.dist(center(matrix,-.5+math.dist(m[12],butt)/scale(matrix,4)),m[12]))
 print(key,'strokes (frame,target,readiness,blocked)',strokes,'choices',transitions,'max step',delta,'butt',ground,'axis residual',gap)
 assert gap<1e-5 and ground>0
def readings(name):
 return {r[0]:kael(r) for r in read(name)}
field=readings('mi-battle')
assert all(field[t][14]>.98 and not field[t][17] for t in [8,128,248,368])
assert field[429][14]==0
ridge=readings('mi-ridge')
assert ridge[8][14]>.98 and ridge[128][14]==0 and ridge[180][14]==1
assert ridge[128][17] and not ridge[180][17]
for row in read('mi-ridge'):
 if row[0] in [0,65,155]:
  hit=max((v for v in row[5] if abs(v['lateral'])<.02),key=lambda v:v['top'])
  print('height fixture',row[0],hit)
  assert hit['overlap']==(row[0]==65)
