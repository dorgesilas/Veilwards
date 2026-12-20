import json,math,collections,hashlib
from pathlib import Path
def read(n):
 a=json.load(open('log/'+n+'.json'))
 assert not a['errors'] and a['hashes']==['d40d81fb238d6073ba6b0dec40ade0deb0cd60a6dcb8ad1a6558624af0dc7028','0dad1c3db81ed2374da39f59bff6e7a3ac66e1f0eb093f9abc5a8a7df4476c87']
 return a['rows']
control=read('controls')
rows=control+read('measure')
history=read('history')
def count(r):
 ticks=collections.defaultdict(int)
 for t in r:ticks[t['kind'],t['scale']]=t['tick']
 print(len(r),'checkpoints',sum(ticks.values()),'ticks',sum(t['banners'] for t in r),'cloth comparisons')
count(rows);count(history)
out=Path('log')
json.dump([[r['kind'],r['phase'],r['scale'],r['tick'],r['state'],r['banners'],r['targets'],r['enemies']] for r in rows],open(out/'states.json','w'))
json.dump([[r['phase'],r['stats']] for r in control if r['stats']],open(out/'render.json','w'),indent=2)
def norm(v):return math.hypot(*v)
def diff(a,b):return max(abs(x-y)for x,y in zip(a,b))
def length(d):
 m,h,_=[p['m']for p in d['props']]
 return norm([h[i+12]+.33*h[i+4]-m[i+12]+.5*m[i+4]for i in range(3)])
bows={};err=collections.defaultdict(float);num=collections.Counter();attack=collections.defaultdict(float)
for r in rows:
 scale=r['scale']
 for a,d in zip(r['old'],r['models'],strict=True):
  k=d['type']
  center=d['slot']==0 and d['archetype']=='regiment'
  assert d['imported']==(a['imported'] or center)
  if not d['imported']:
   assert a==d
   num['excluded']+=1
   continue
  if not d.get('factor'):
   assert not center
   continue
  if center:
   assert a['scale']==1.09 and d['scale']==1
   peers=[m for m in r['models']if m['squadId']==d['squadId'] and m['slot']!=0 and m['imported'] and m['type']==k]
   assert peers
   for m in peers:
    assert m['batch']==d['batch']
    assert [(p['id'],p['color'])for p in m['props']]==[(p['id'],p['color'])for p in d['props']]
    for p,q in zip(m['props'],d['props']):
     for j in (0,4,8):assert abs(norm(p['m'][j:j+3])-norm(q['m'][j:j+3]))<1e-6
   num['center']+=1
   if r['kind']=='combat':attack[k]=max(attack[k],d['draw'],d['swing'])
  elif k in ['knight','healer','vanguard']:
   assert a['parts']==d['parts'] and a['props']==d['props']
   num[k]+=1
  assert abs(d['factor']-scale*1.1)<1e-8
  for p in d['parts']:assert abs(norm(p[:3])/.515-scale)<1e-6
  err['hand']=max(err['hand'],d['error'])
  if k=='archer':
   assert len(d['props'])==2
   for p in d['props']:
    assert p['region'] in ['body','string']
    base=bows.setdefault((scale,p['region']),p['m'])
    err['bow basis']=max(err['bow basis'],diff(base[:12],p['m'][:12]))
    err['bow offset']=max(err['bow offset'],diff(base[12:],p['m'][12:]))
   assert abs(norm(d['props'][0]['m'][:3])-.515*.935*scale)<1e-7
   num['bow']+=1
  if k=='lancer':
   if not center:err['length ratio']=max(err['length ratio'],abs(length(d)/length(a)-.85))
   for p in d['props']:
    m=p['m'];tilt=d['tilt']
    for j in (4,12):
     err['axis']=max(err['axis'],abs(m[j]),abs(m[j+1]*math.sin(tilt)-m[j+2]*math.cos(tilt)))
   num['lance']+=1
assert max(err.values())<2e-6
assert len(attack)==4 and min(attack.values())>.6
print(num,dict(err),dict(attack))
for s in [1,1.06,1.14]:
 def sample(kind,phase):
  return [(r['tick'],d)for r in rows if r['scale']==s and r['kind']==kind and r['phase']==phase for d in r['models']if d['imported']]
 def main(kind,phase):return [(t,d)for t,d in sample(kind,phase)if d['slot']==0 and d['squadId']==0]
 def low(k,p):return min(w['low']for _,d in sample(k,p)for w in d['props'])
 rest=main('bow','idle')[0][1]['grip']
 reach=max(d['grip'][2] for _,d in main('bow','fire'))-rest[2]
 assert reach>.025 and math.dist(main('bow','reset')[-1][1]['grip'],rest)<.001
 print(s,'bow reach',reach,'release frames',sum(d['release'] for t,d in sample('bow','fire')),'clearance',low('bow','fire'))
 idle=main('lance','idle')[0][1]
 hits=main('lance','engage')
 at=next(t for t,d in hits if d['tilt']==1.51)
 first=next(t for t,d in hits if d['swing']>.01)
 assert at<=first and all(d['tilt']==1.51 for t,d in hits if t>=at)
 assert main('lance','reset')[-1][1]['tilt']==.035
 ready=next(d for t,d in hits if d['tilt']==1.51 and d['swing']==0)
 excursion=max(d['grip'][2] for t,d in hits)-ready['grip'][2]
 assert .015<excursion<.065 and low('lance','idle')>0
 print(s,'length',length(idle),'idle/march/slope turn gaps',low('lance','idle'),low('slope','march'),low('slope','turn'),'ready/first swing',at,first,'stab',excursion)
 for kind,phase in [('lance','retarget'),('bow','switch'),('lance','death')]:
  r=next(r for r in reversed(rows)if r['kind']==kind and r['phase']==phase and r['scale']==s)
  print(kind,phase,r['targets'],r['enemies'])
print('minimum local gap',min(p['low']for r in rows for m in r['models']if m.get('factor')for p in m['props']))
print('Approach fixture',[(t['tick'],t['targets'][0][1],round(next(m['tilt']for m in t['models']if m['slot']==0),3)) for t in control if t['kind']=='approach'])
print('custom colors',[(m['type'],[(p['id'],p['color'])for p in m['props']]) for m in control[-1]['models']if m['slot']==0 and m['squadId']%2==0])
print('active UI events',len(json.load(open('log/standalone.json'))['events']))
# Independently evaluate the butt center against the neighboring walkable tile.
cross=[]
for r in rows:
 if r['kind']!='slope':continue
 for d in r['models']:
  m=d['props'][0]['m']
  x,y,z=[m[12+j]-.5*m[4+j]for j in range(3)]
  c,s=math.cos(d['heading']),math.sin(d['heading'])
  i=round(9+d['hand'][0]+x*c+z*s);j=round(7+d['hand'][2]+z*c-x*s)
  h=.34 if (i*19+j*13)%11<3 else .58 if (i*7+j*3)%19==0 else 0
  if d['hand'][1]+y<h:cross.append((i,j))
print('Butt center below neighboring walkable tile samples',collections.Counter(cross))
for k,ph in [('bow','fire'),('lance','engage')]:
 samples=[(r['tick'],d) for r in rows if r['scale']==1 and r['kind']==k and r['phase']==ph for d in r['models'] if d['squadId']==0 and d['slot']==0]
 with open(out/(k+'-trace.json'),'w') as f:
  json.dump([[t,d['draw'],d['swing'],d['release'],d['grip'],[p['m']for p in d['props']]]for t,d in samples],f)
 signal=[d['release'] if k=='bow' else d['swing']>.4 for _,d in samples]
 print(k,'center release or swing runs',sum(a and not b for a,b in zip(signal,[False]+signal)))
print('stepped terrain samples',sum(len(t['models']) for t in rows if t['kind']=='slope'))
