from fit import *
from pathlib import Path
import math
def read(name):
 for line in open('log/'+name+'.jsonl'):yield json.loads(line)
def scale(m,index):return math.hypot(*m[index:index+3])
def center(m,y):return [m[12+i]+m[4+i]*y for i in range(3)]
def kael(row):return next(m for m in row[4] if m[0]==1 and m[1]==None)
assert json.load(open('log/c01-geo.json'))==json.load(open('log/c02-geo.json'))
# Use the actual sword planes for clearance and actual transformed handle midpoint for enclosure.
assert (B[:60]@[0,1,-.4]).max()<(B[60:144]@[0,1,-.4]).max()
for (k,s,a,f),(k2,t,b,g) in zip(load('c01'),load('c02'),strict=True):
 assert k==k2 and np.array_equal(a,b) and np.array_equal(f,g)
 assert np.array_equal(s[:,:,:3],t[:,:,:3])
 delta=f*.029*np.linalg.norm(s[:,:3,0],axis=1)[:,None]-s[:,:3,1]*(0 if k=='bran' else .025)
 err=np.abs(t[:,:3,3]-s[:,:3,3]-delta).max()
 before,after=measure(s,a),measure(t,b)
 print(k,len(s),'maximum shift error',err,'minimum guard, pommel, cuff plane, cuff pommel, midpoint inset',after.min(0)[:5],'front excess before/after',before[:,5].max(),after[:,5].max())
 assert err<1e-6 and after.min(0)[:5].min()>0 and after[:,5].max()<0
for i,(ref,a,b) in enumerate(zip(read('ref-reg'),read('c01-reg'),read('c02-reg'),strict=True)):
 assert ref[:3]==a[:3]==b[:3]
 for r,p,q in zip(ref[3],a[3],b[3],strict=True):
  assert r=={k:v for k,v in p.items() if k not in ['blocked','locked','arm']}
  if p['type']=='vanguard':
   dp=p.pop('props');dq=q.pop('props')
   assert len(dp)==len(dq)==1 and dp[0][0]==dq[0][0]
   change=np.subtract(dq[0][2][12:15],dp[0][2][12:15])
   assert abs(dq[0][1]-dp[0][1]-change[1])<1e-6
   assert np.allclose(np.subtract(q.pop('tip'),p.pop('tip')),change,atol=1e-6)
  assert p==q
assert i==664
print('C05/C01/C02 Regiment frames',i+1)
for scene,count in dict(battle=430,walk=340,uneven=124,high=210,slope=210,block=210,shortwalk=104).items():
 heal=[];staff=0
 for index,(a,b) in enumerate(zip(read('c01-'+scene),read('c02-'+scene),strict=True)):
  assert a[:4]==b[:4] and a[5]==b[5]
  if b[2][4][1]==2:heal.append([b[0],b[2][3][0]])
  for p,q in zip(a[4],b[4],strict=True):
   if q[2]=='vanguard':
    assert p[:16]==q[:16] and p[17:]==q[17:]
    old,new=p[16][0],q[16][0]
    assert len(p[16])==len(q[16])==1 and old[0]==new[0] and old[2][:12]==new[2][:12]
    assert abs(new[1]-old[1]-new[2][13]+old[2][13])<1e-6
   elif q[2]=='healer' and q[1] is None:
    assert p[:10]==q[:10] and p[11:]==q[11:]
    assert [i for i in range(5) if p[10][i]!=q[10][i]]==[2,4]
    staff=max(staff,math.dist(center(q[16][0][2],.545),q[12]))
   else:assert p==q,(scene,index,p[:3])
 assert index+1==count and staff<1e-5
 print(scene,count,'matched, staff residual',staff,'heals',heal[:4])
for key in ['c01-battle','c02-battle','c02-uneven','c02-high','c02-slope','c02-block','c02-ridge']:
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
field=readings('c02-battle')
assert all(field[t][14]>.98 and not field[t][17] for t in [8,128,248,368])
assert field[429][14]==0
ridge=readings('c02-ridge')
assert ridge[8][14]>.98 and ridge[128][14]==0 and ridge[180][14]==1
assert ridge[128][17] and not ridge[180][17]
for row in read('c02-ridge'):
 if row[0] in [0,65,155]:
  hit=max((v for v in row[5] if abs(v['lateral'])<.02),key=lambda v:v['top'])
  print('height fixture',row[0],hit)
  assert hit['overlap']==(row[0]==65)
for i,(a,b) in enumerate(zip(read('c01-foot'),read('c02-foot'),strict=True)):
 assert a==b
 if i==0:
  assert a[3][0]['type']=='knight' and [x[0] for x in a[3][0]['props']]==['outer','inner',None]
assert i==349
print('Foot Knight control including shield and straight sword',i+1)
