import math,collections,json
from pathlib import Path
def data(name):return json.load(open('log/'+name+'.json'))['rows']
def check(fr,scale):
 models={(m['id'],m['i']):m for m in fr['models']}
 counts=collections.Counter()
 for q in fr['calls']:
  d=models[q['squad'],q['slot']]
  assert d['type']=='lancer' and not d['backup']
  s,c=math.sin(d['heading']),math.cos(d['heading'])
  best=100
  for p in models.values():
   if d is p or d['id']!=p['id']:continue
   x=(p['root'][0]-d['root'][0])/scale;z=(p['root'][2]-d['root'][2])/scale
   along=x*s+z*c
   if along<=.055:continue
   best=min(best,math.hypot(x*c-z*s+.135,max(0,along-.64)))
  if best<.16-1e-8:assert q['blocked']
  if best>.19+1e-8:assert not q['blocked']
  counts['band' if .16<=best<=.19 else 'resolved']+=1
  counts['blocked' if q['blocked'] else 'clear']+=1
 return counts
for name in ['primary','kit','controls']:
 rows=data(name)
 for k in 'ab':
  latch={};fail=[];counts=collections.Counter();sizes=[];angle=[];center=0
  for t in rows:
   fr=t[k];scale=t['scale'];counts+=check(fr,scale)
   for d in fr['models']:
    if d['type'] not in ('vanguard','lancer','knight') or d.get('body') is None:continue
    if t['kind'] in ('vanguard','lancer','knight') and t['phase']=='sustain' and d['id']==0:
     tx=d['axis'][0]+d['origin'][0]-d['root'][0];tz=d['axis'][1]+d['origin'][1]-d['root'][2]
     theta=d['heading']-math.atan2(tx,tz)
     angle.append(abs(math.degrees(math.atan2(math.sin(theta),math.cos(theta)))))
    if d['type']!='lancer':continue
    key=(t['kind'],scale,t['compact'],d['id'],d['i'])
    if key in latch:
     prev,role,active=latch[key]
     if active and abs(d['swing'])>.008 and t['tick']==prev+1 and d['role']!=role:fail.append(key)
    latch[key]=(t['tick'],d['role'],abs(d['swing'])>.008)
    if d['i']==0 and d['role'] and d['swing']>.3 and d['tilt']<.08:center+=1
  print(name,k,dict(counts),'adjacent stroke flips',len(fail),'center bashes',center,'max heading residual degrees',max(angle,default=None))
  assert not fail
 for t in rows:
  if t['kind']=='toggle':print('toggle',t['phase'],t['tick'],t['b']['models'][0]['goal'])
 print('exact classification schedule matches',sum([(c['squad'],c['slot'])for c in t['a']['calls']]==[(c['squad'],c['slot'])for c in t['b']['calls']]for t in rows),'of',len(rows))
