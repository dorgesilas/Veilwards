from pathlib import Path
import math,json,collections,itertools,statistics,csv,sys
out=Path('log')
def read(name):
 data=json.load(open(out/(name+'.json')))
 assert not data['errors'] and data['hashes']==['f2cfcfec3e1410550fb08e661d378e6b2ea021a5303741baa8b654718bea04aa','42429a3d044884f69118b745b3d69a30df5f977f3dcd7384c67ae46c9d84c89f']
 return data
def local(m,key):
 x,z=m[key][:2] if key not in ('root','body') else (m[key][0]-m['origin'][0],m[key][2]-m['origin'][1])
 dx,dz=m['axis'];n=math.hypot(dx,dz) or 1
 return ((x*dz-z*dx)/n,(x*dx+z*dz)/n)
def width(p):return max(p)-min(p)
def stats(ms):
 lanes=[local(m,'home')[0]for m in ms]
 p=[local(m,'body')for m in ms]
 crosses=sum((lanes[i]-lanes[j])*(p[i][0]-p[j][0])<-.00001 for i,j in itertools.combinations(range(len(ms)),2))
 return [width(lanes),width([local(m,'goal')[0]for m in ms]),width([q[0] for q in p]),min(math.dist(a,b)for a,b in itertools.combinations(p,2)),sum(abs(x)<.20 for x,z in p),crosses,statistics.mean(q[1]-local(m,'home')[1]for q,m in zip(p,ms)if abs(local(m,'home')[0])>.20)]
if 'primary' in sys.argv:
 rows=read('primary')['rows'];print('kind phase build home goal torso minDistance central inversions outerAdvance')
 with open(out/'frontage.csv','w')as f:
  w=csv.writer(f);w.writerow('class phase tick build half member station homeX homeZ requestedX requestedZ acceptedX acceptedZ offX offZ lunge rootX rootY rootZ torsoX torsoY torsoZ heading swing lateral forward'.split())
  for t in rows:
   for k in 'ab':
    for d in t[k]['models']:
     w.writerow([t['kind'],t['phase'],t['tick'],k,d['id'],d['i'],d['station'],*d['home'],*(d.get('request')or['',''])[:2],*d['goal'],*d['off'],d['lunge'],*d['root'],*d['body'],d['heading'],d['swing'],*local(d,'body')])
 for (kind,phase),seq in itertools.groupby(rows,lambda r:(r['kind'],r['phase'])):
  group=list(seq)
  for k in 'ab':
   arr=[stats([m for m in t[k]['models']if m['id']==0])for t in group]
   print(kind,phase,k,*[round(statistics.mean(v) if phase=='sustain' else v[-1],4)for v in zip(*arr)])
 for kind in ['vanguard','lancer','knight']:
  for k in 'ab':
   ts=[t for t in rows if t['kind']==kind and t['phase'] in ('contact','sustain')]
   print('peak swings',kind,k,[round(max(m['swing']for t in ts for m in t[k]['models']if m['id']==0 and m['i']==i),3) for i in range(5)])
if 'suite' in sys.argv:
 allrows=[];costs=[];kit=[];worst=0;trace=[];bases={}
 for name in ['primary','controls','kit','history']:
  src=read(name);rows=src['rows'];ticks={};flags=0
  for r in rows:
   ticks[r['kind'],r['scale'],r['compact']]=r['tick']
   flags+=len(r['b']['flags'])
   trace.append([name,r['kind'],r['phase'],r['scale'],r['compact'],r['tick'],r['state'],r['targets'],r['enemies'],r['a']['calls'],r['b']['calls']])
   for k in 'ab':
    fr=r[k];checks=collections.Counter()
    for call in fr['calls']:
     assert call['pairs']<=4
     checks[call['squad']]+=call['pairs']
    worst=max([worst,*checks.values()])
    for d in fr['models']:
     if r['kind']=='backup' and d['id']==2:assert abs(d['scale']-1.14)<1e-6
     elif d.get('scale') and d['type'] in ['lancer','vanguard','knight','archer']:assert abs(d['scale']-r['scale'])<1e-6
     if d.get('props') and d['type']=='archer':
      for p in d['props']:
       ref=bases.setdefault(p['region'],p['m']);assert max(abs(a-b)for a,b in zip(ref,p['m']))<1e-6
  print(name,len(rows),sum(ticks.values()),flags,'planner ms/count',*[tuple(round(sum(q),4)for q in zip(*(v[i] for v in src['times'])))for i in [2,3]])
  allrows+=rows
  if name=='kit':kit=rows
 print('max checks',worst);assert worst<=20
 json.dump(trace,open(out/'state-checks.json','w'))
 for kind in ['vanguard','lancer','knight','crowd','combat','diag','pivot','slope','toggle','lance']:
  for k in 'ab':
   same=cross=fallback=rests=0;step=0;prev={};lanes=[]
   for r in allrows:
    if r['kind']!=kind:continue
    for d in r[k]['models']:
     if not d.get('body'):continue
     key=(r['scale'],r['compact'],d['id'],d['i'])
     if key in prev:
      at,v=prev[key]
      if 0<r['tick']-at<10:step=max(step,math.dist(v,d['off'])/(r['tick']-at))
     prev[key]=r['tick'],d['off']
     if d.get('request') and d['type'] in ['vanguard','lancer','knight']:
      if math.dist(d['goal'],d['request'][:2])>1e-6:fallback+=1
      if math.dist(d['goal'],d['home'])<1e-6:rests+=1
    for a,b in itertools.combinations(r[k]['models'],2):
     if a.get('body') and b.get('body') and math.dist(a['body'][::2],b['body'][::2])<.22*r['scale']:
      if a['id']==b['id']:same+=1
      else:cross+=1
   print(kind,k,'same/cross/fallback/home/max off per tick',same,cross,fallback,rests,round(step,5))
 for (s,c),grp in itertools.groupby(kit,lambda r:(r['scale'],r['compact'])):
  ts=list(grp)
  for k in 'ab':
   ds=[d for t in ts if t['phase']=='engage'for d in t[k]['models']]
   first=ts[0][k]['models'][0]
   def length(d):
    m,h,_=[p['m']for p in d['props']]
    return math.hypot(*(h[12+i]+.33*h[4+i]-m[12+i]+.5*m[4+i] for i in range(3)))
   assert all(abs(length(d)-.681057*s)<1e-6 for d in ds)
   calls=[q for t in ts for q in t[k]['calls']]
   print('kit',s,c,k,'length gap error thrust bash calls pairs',round(length(first),5),round(first['props'][0]['low'],5),max(d['err']for d in ds),sum(d['swing']>.3 and d['tilt']>1.5 for d in ds),sum(d['swing']>.3 and d['tilt']<.08 for d in ds),len(calls),sum(q['pairs']for q in calls))
