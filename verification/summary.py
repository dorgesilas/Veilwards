import json,math,collections,statistics
from pathlib import Path
out=Path('log')
def read(n):
 d=json.load(open(out/(n+'.json')))
 assert not d['errors']
 print(n,d['hashes'][1])
 return d['rows']
r=read('controls')+read('measure')
hist=read('history')
def totals(rows):
 ticks=collections.defaultdict(int)
 for t in rows:ticks[t['kind'],t['scale']]=t['tick']
 print(len(rows),'checks',sum(ticks.values()),'ticks',sum(t['banners'] for t in rows),'cloth matches')
totals(r);totals(hist)
def endpoints(d):
 m,h,_=[p['m']for p in d['props']]
 return [[p[12+i]+a*p[4+i]+d['grip'][i] for i in range(3)]for p,a in [(m,-.5),(h,.33)]]
def overlap(d,others,scale):
 a,b=endpoints(d)
 u,v=b[0]-a[0],b[2]-a[2]
 c,s=math.cos(d['heading']),math.sin(d['heading'])
 hits=[0,0]
 for m in others:
  if d is m or m['enemy'] or m['hero']:continue
  dx=m['x']-d['x'];dz=m['z']-d['z']
  x=dx*c-dz*s-a[0];z=dx*s+dz*c-a[2]
  f=max(0,min(1,(x*u+z*v)/max(1e-10,u*u+v*v)))
  if math.hypot(x-f*u,z-f*v)<.135*scale:hits[d['squadId']!=m['squadId']]+=1
 return hits
err=collections.defaultdict(float); roles=collections.Counter(); hits=collections.Counter(); examples={}
cross=collections.Counter();minimum=collections.defaultdict(lambda:1);maxpairs=0
log=[];traces=[];last={};flicker=0
for t in r:
 scale=t['scale'];kind=t['kind'];phase=t['phase'];tick=t['tick']
 pairs=collections.Counter();unique=set()
 for q in t['calls']:
  key=q['squad'],q['slot']
  assert key not in unique and q['pairs']<=4
  unique.add(key);pairs[q['squad']]+=q['pairs']
  if q['blocked'] and q['backup']:examples.setdefault('backup',(kind,tick,key))
 maxpairs=max(maxpairs,max(pairs.values(),default=0))
 log.append([kind,scale,phase,tick,t['state'],t['banners'],t['targets'],t['enemies'],t['cost'],t['calls']])
 for d,old in zip(t['models'],t['old'],strict=True):
  if not d['imported'] or d['type']!='lancer' or d['archetype']!='regiment':continue
  assert d['factor']==1.1*scale and d['scale']==1
  for mat in d['parts']:assert abs(math.hypot(*mat[:3])/.515-scale)<1e-6
  for j in [0,1,3,4]:assert d['parts'][j]==old['parts'][j]
  assert [(p['id'],p['color'])for p in d['props']]==[(p['id'],p['color'])for p in old['props']]
  err['ratio']=max(err['ratio'],abs(math.dist(*endpoints(d))/math.dist(*endpoints(old))-.775))
  err['hand']=max(err['hand'],d['error'])
  for p in d['props']:
   m=p['m']
   for j in [4,12]:err['axis']=max(err['axis'],abs(m[j]),abs(m[j+1]*math.sin(d['tilt'])-m[j+2]*math.cos(d['tilt'])))
  minimum[scale,kind,phase]=min(minimum[scale,kind,phase],d['props'][0]['low'])
  if kind=='slope':
   for label,item in [('C03',old),('C04',d)]:
    (x,y,z),_=endpoints(item)
    c,s=math.cos(d['heading']),math.sin(d['heading'])
    i=round(9+d['x']+x*c+z*s);j=round(7+d['z']+z*c-x*s)
    h=.34 if (i*19+j*13)%11<3 else .58 if (i*7+j*3)%19==0 else 0
    cross[label,scale]+=int(d['y']+y<h)
  if kind=='lance' and phase=='engage':
   for label,item,others in [('C03',old,t['old']),('C04',d,t['models'])]:
    a,b=overlap(item,others,scale)
    hits[scale,label,'same']+=a;hits[scale,label,'other']+=b
   roles[scale,d['role']]+=1
   if scale==1:
    key=d['squadId'],d['slot']
    if key in last and abs(last[key]['swing'])>.008 and abs(d['swing'])>.008 and last[key]['role']!=d['role']:flicker+=1
    last[key]=d
    traces.append([tick,*key,d['role'],d['swing'],d['tilt'],d['grip'],endpoints(d),d['x'],d['z'],d['heading']])
  if kind=='pivot' and phase in ['reengage','loss','restore'] and d['role']!=None:
   examples.setdefault((phase,d['slot'],d['role']),(tick,d['squadId'],round(d['heading'],3)))
assert maxpairs<=20 and max(err.values())<1e-6 and not flicker
print('max pairs',maxpairs,'errors',dict(err),'flicker',flicker,'min shaft gap',min(minimum.values()))
print('pivot and backup',examples)
for scale in [1,1.06,1.14]:
 def samples(phase):return [(t['tick'],d)for t in r if t['scale']==scale and t['kind']=='lance' and t['phase']==phase for d in t['models'] if d['imported'] and d['squadId']==0]
 idle=samples('idle')[0][1]
 print('scale',scale,'length',math.dist(*endpoints(idle)),'idle/march/turn',minimum[scale,'lance','idle'],minimum[scale,'slope','march'],minimum[scale,'slope','turn'],'step crosses',cross['C03',scale],cross['C04',scale])
 for role in [False,True]:
  group=[d for _,d in samples('engage') if d['role']==role and (d['tilt']<.06 if role else d['tilt']>1.50)]
  peak=max(d['grip'][2]for d in group if d['swing']>.5)
  rest=statistics.median(d['grip'][2]for d in group if abs(d['swing'])<.001 and d['motion']<.01)
  print('blocked',role,'samples',roles[scale,role],'peak grip excursion',peak-rest,'tip max',max(endpoints(d)[1][2]for d in group),'butt min',min(endpoints(d)[0][2]for d in group))
 print('projected pairs same/cross',[(k,hits[scale,k,'same'],hits[scale,k,'other']) for k in ['C03','C04']])
print('first ready, positive swing',next(v[0]for v in traces if v[1:3]==[0,0]and v[5]==1.51),next(v[0]for v in traces if v[1:3]==[0,0]and v[4]>.008))
for k in ['lance','crowd','pivot','backup','mixed','combat','all']:
 ts=[t for t in r if (t['kind']==k or k=='all')and (k!='lance'or t['scale']==1 and t['phase']=='engage')]
 qs=[q for t in ts for q in t['calls']]
 print(k,len(ts),'frames',len(qs),'choices',sum(q['blocked']for q in qs),'blocked',sum(q['pairs']for q in qs),'pairs','mean ms',round(statistics.mean(t['cost']for t in ts),5))
for t in r:
 if t['stats']:print(t['kind'],t['phase'],t['tick'],[[k[x]for x in ['calls','triangles','geometryBytes','materials','batches','infantryBatches','imported','moving','swings']]for k in t['stats']])
json.dump(log,open(out/'states.json','w'))
json.dump(traces,open(out/'poses.json','w'))
json.dump([[t['kind'],t['phase'],t['tick'],t['stats']]for t in r if t['stats']],open(out/'render.json','w'),indent=2)
for k in ['crowd','pivot','combat','backup']:
 for key in ['old','models']:
  nums=[overlap(d,t[key],1)for t in r if t['kind']==k for d in t[key] if d['type']=='lancer' and d['archetype']=='regiment' and d['imported']]
  print(k,key,len(nums),'same/cross',list(map(sum,zip(*nums))))
for t in r:
 if t['kind']=='lance' and t['scale']==1 and t['tick'] in [9,23,28,258,498]:
  print('sample',t['tick'],t['targets'],[(d['slot'],d['role'],round(d['swing'],3))for d in t['models'] if d['squadId']==0])
rev=read('reverse')
back=[[t['tick'],q]for t in rev for q in t['calls']if q['backup'] and q['blocked']]
assert back
print('Backup responses',len(back),'in',len(rev),'comparisons',back[:2])
json.dump(back,open(out/'backup.json','w'))
# Identify one real peer behind the front line whose own corridor is clear.
for t in r:
 if t['kind']!='pivot' or t['phase'] not in ['loss','restore','reengage']:continue
 for d in t['models']:
  if d['role']!=False or d['tilt']<1.5 or d['enemy']:continue
  c,s=math.cos(d['heading']),math.sin(d['heading'])
  peers=[((p['x']-d['x'])*s+(p['z']-d['z'])*c,(p['x']-d['x'])*c-(p['z']-d['z'])*s)for p in t['models'] if p['squadId']==d['squadId'] and p!=d]
  if max(z for z,x in peers)>.2 and all(z<=.055 or abs(x+.135)>.16 for z,x in peers):
   print('Clear behind peer',t['phase'],t['tick'],d['squadId'],d['slot'],peers)
   break
 else:continue
 break
