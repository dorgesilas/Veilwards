import json,math,numpy as np
from scipy.spatial import ConvexHull
def read(name):
 for line in open('log/'+name+'.jsonl'):yield json.loads(line)
def scale(m,index):return math.hypot(*m[index:index+3])
def center(m,y):return [m[12+i]+m[4+i]*y for i in range(3)]
def kael(row):return next(m for m in row[4] if m[0]==1 and m[1]==None)
def mat(v):return np.array(v).reshape(4,4).T
arm,sword=map(np.array,json.load(open('log/base-geo.json')))
assert json.load(open('log/base-geo.json'))==json.load(open('log/c01-geo.json'))
mitt=arm[:,3]==6
# Positions of the submitted unindexed blade, guard, handle and pommel.
blade,guard,handle,pommel=np.split(sword,[60,144,192])
assert np.allclose([guard[:,1].max(),pommel[:,1].min()],[-.066,.099])
def inspect(m):
 t=np.linalg.inv(mat(m[16][0][2]))@mat(m[-1])
 pts=arm[:,:3]@t[:3,:3].T+t[:3,3]
 hand=pts[mitt]
 wrist=pts[~mitt]
 # Oblique separating plane for the cuff behind the crossguard.
 normal=np.array([0,1,-.4])
 return [hand[:,1].min()-guard[:,1].max(),pommel[:,1].min()-hand[:,1].max(),
 (wrist@normal).min()-(guard@normal).max(),pommel[:,1].min()-wrist[:,1].max(),
 np.count_nonzero(np.all(hand@guardPlanes[:,:3].T+guardPlanes[:,3]<0,axis=1))]
# Grip midpoint lies inside the mitten. The two wrist separating
# planes also bound the blade because it lies below the guard.
assert (blade@np.array([0,1,-.4])).max()<(guard@np.array([0,1,-.4])).max()
assert (ConvexHull(arm[mitt,:3]).equations@[-.14,-.229,-.002,1]).max()<-.02
guardPlanes=ConvexHull(guard).equations
for scene in ['battle','walk','uneven','high','slope','block','shortwalk']:
 heal=[];staff=grip=0;before=[];after=[]
 for index,(a,b) in enumerate(zip(read('base-'+scene),read('c01-'+scene),strict=True)):
  assert a[:4]==b[:4] and a[5]==b[5],(scene,index)
  if b[2][4][1]==2:heal.append([b[0],b[2][3][0]])
  for p,q in zip(a[4],b[4],strict=True):
   assert p[:10]==q[:10] and p[11]==q[11] and p[14:16]==q[14:16] and p[17:]==q[17:]
   assert p[10][1::2]==q[10][1::2]
   if q[0]==0 and q[1] is None:
    assert p[10]==q[10] and p[16][0][2][:12]==q[16][0][2][:12]
    before.append(inspect(p));after.append(inspect(q))
    assert math.dist(q[12],center(q[16][0][2],.0165))<1e-5
   elif q[2]=='healer':
    assert p[10][0]!=q[10][0] and p[12:]==q[12:]
    if q[1] is None:staff=max(staff,math.dist(center(q[16][0][2],.545),q[12]))
   elif q[2]=='lancer' and q[1] is None:
    assert p[10][0]!=q[10][0] and p[10][1:]==q[10][1:] and p[12:]==q[12:]
   else:assert p==q,(scene,index,p[:3])
   if scene in ['slope','block'] and q[0]==1 and q[1]!=None:
    # Fixture shifts the peer root after window.record. Compare to P03 above.
    assert p[13]==q[13]
   else:grip=max(grip,q[13])
 print(scene,index+1,'equal state, HP, flags, gait, boots, unaffected weapons. Heal',heal[:4],'staff',staff,'grip',grip)
 print('minimum hand guard/pommel, wrist guard/pommel, guard interior vertices',np.min(before,0),np.min(after,0))
 assert max(staff,grip)<1e-5 and np.min(after,0)[:4].min()>0
 assert np.max(after,0)[4]==0 and np.min(before,0)[4]>0
 assert len(after)==index+1
 assert index+1==dict(battle=430,walk=340,uneven=124,high=210,slope=210,block=210,shortwalk=104).get(scene)
for key in ['base-battle','c01-battle','c01-uneven','c01-high','c01-slope','c01-block','c01-ridge']:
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
field=readings('c01-battle')
assert all(field[t][14]>.98 and not field[t][17] for t in [8,128,248,368])
assert field[429][14]==0
ridge=readings('c01-ridge')
assert ridge[8][14]>.98 and ridge[128][14]==0 and ridge[180][14]==1
assert ridge[128][17] and not ridge[180][17]
for row in read('c01-ridge'):
 if row[0] in [0,65,155]:
  hit=max((v for v in row[5] if abs(v['lateral'])<.02),key=lambda v:v['top'])
  print('height fixture',row[0],hit)
  assert hit['overlap']==(row[0]==65)
