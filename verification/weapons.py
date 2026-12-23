from check import rows
import math
def pt(m,y):return [m[12+i]+y*m[4+i] for i in range(3)]
def length(m):return math.hypot(*m[4:7])
ratio=0
offset=0
bow=0
cue=0
for a,b in zip(rows('old-base'),rows('new-base')):
 for m,n in zip(a[3],b[3]):
  if m['slot']!=None:continue
  if m['type']=='vanguard':
   assert m['hash']==n['hash']
   ratio=max(ratio,abs(length(n['props'][0][2])/length(m['props'][0][2])-.94))
   offset=max(offset,abs(math.dist(m['hand'],n['hand'])-.515*1.30*.018))
  if m['type']=='archer':
   cue+=int(n['draw']>.1)
   limb,string=[p[2] for p in n['props'][:2]]
   for y in [.5,1.45]:
    point=[limb[12+i]-.04*limb[i]+y*limb[4+i] for i in range(3)]
    bow=max(bow,math.dist(point,pt(string,-.5 if y==.5 else .5)))
print('sword ratio error',ratio,'offset error',offset,'string gap',bow,'draw samples',cue)
for case in ['new-base','kw-control','kw-low','kw-high','ref-reg']:
 peak=0
 minimum=9
 latched={}
 for i,state,flags,models in rows(case):
  for m in models:
   if m['type']!='lancer':continue
   shaft=m['props'][0][2]
   tip=next(p[2] for p in m['props'] if p[0]=='tip')
   bottom=pt(shaft,-.5)
   point=pt(tip,.33)
   minimum=min(minimum,m['props'][0][1])
   axis=[v/length(shaft) for v in shaft[4:7]]
   d=math.dist(m['hand'],bottom)
   peak=max(peak,math.dist([x+y*d for x,y in zip(bottom,axis)],m['hand']))
   key=(m['id'],m['slot'])
   if m.get('locked'):
    if key in latched:assert latched[key]==m['blocked']
    latched[key]=m['blocked']
   else:latched.pop(key,None)
 print(case,'min butt',minimum,'grip line residual',peak)
