"""Read-only matrix analysis of shipped M01. No pose is submitted or changed."""
from pathlib import Path
import csv,json,gzip,math,shutil
from math import sin,cos,hypot,dist
here=Path(__file__).parent
work=Path('dist/a05')
def segment(axis,p,spear):
 x,z,u,v=axis
 lo,hi=(-.168,.54) if spear else (.061,.306)
 k=max(lo,min(hi,((p[0]-x)*u+(p[1]-z)*v)/max(1e-10,u*u+v*v)))
 return hypot(x+k*u-p[0],z+k*v-p[1])
def full_key(m,spear):
 # Analytic projection of the final authored key at the measured station and yaw.
 yaw=m['yaw']
 x,z,pitch,az=(-.105,.065,1.45,.16) if spear else (.108,.194,1.88,.18)
 u,v=sin(pitch)*sin(yaw+az),sin(pitch)*cos(yaw+az)
 return [m['base'][0]+x*cos(yaw)+(z+.082)*sin(yaw)+(.064*u if spear else 0),
         m['base'][1]-x*sin(yaw)+(z+.082)*cos(yaw)+(.064*v if spear else 0),u,v]
def rounded(x):return round(x,5) if isinstance(x,float) else x
def ids(xs):return ','.join(map(str,xs)) or '—'
def save(name,rows):
 with (here/name).open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=rows[0],lineterminator='\n')
  w.writeheader();w.writerows([{k:rounded(v) for k,v in row.items()} for row in rows])
cues=[];members=[]
for file in sorted(work.glob('*.gz')):
 d=json.load(gzip.open(file));rows=d['rows'];spear=d['role']=='lancer'
 assert len(rows)==210 and d['span']==16.6 and d['formation']=='balanced'
 assert all(len(r['members'])==5 and r['hp']==55 for r in rows)
 assert sum('rank' in r for r in rows)==sum('remember' in r for r in rows)==sum(e['event']=='attack' for r in rows for e in r['events'])
 assert bool(any(r['step'] for r in rows))==(d['mode']=='close')
 for i,r in enumerate(rows):
  if 'rank' not in r:continue
  a,h,b=r['events']
  assert [a['event'],h['event'],b['event']]==['attack','hit','damage']
  assert a['actionId']==h['actionId']==b['actionId'] and a['kind']=='main'
  assert r['remember']==[r['t'],h['targetId'],'stab'] and h['targetId']==r['enemy']==b['targetId']
  target=next(e[1:] for e in d['enemies'] if e[0]==r['enemy'])
  rank=[m['id'] for m in r['rank']]
  armed=[m[0] for m in sorted(r['armed'],key=lambda m:m[1])]
  assert armed==rank[:2] and sorted(rank)==list(range(5))
  started=[];finished=[];strong=[];possible=[]
  for m in r['members']:
   j=m['id'];idx=rank.index(j);q=r['rank'][idx]
   series=[(w,w['stroke'][str(j)],w['members'][j]) for w in rows[i:i+27] if str(j) in w['stroke'] and w['stroke'][str(j)]['at']==r['at']]
   assert bool(series)==(j in armed)
   active=[(w,p,n) for w,p,n in series if p['started']]
   if active:started.append(j)
   if active and series[-1][1]['expired']:finished.append(j)
   if any(n['swing']>.8 and (not spear or n['ready']>.95) for w,p,n in active):strong.append(j)
   assert all(w['members'][j]['id']==j for w in rows[i:i+17])
   key=full_key(m,spear)
   gap=segment(key,target,spear)
   peer=min(segment(key,[o['x'],o['z']],spear) for o in r['members'] if o!=m)
   if gap<=.190*1.06*.515:possible.append(j)
   members.append(dict(case=file.stem,action=a['actionId'],t=r['t'],target=r['enemy'],slot=j,
    x=m['x'],z=m['z'],yaw=m['yaw'],displayDistance=dist([m['x'],m['z']],target),
    preDistance=q['distance'],bias=q['bias'],score=q['distance']+q['bias'],rank=idx+1,
    goalX=q['goal'][0],goalZ=q['goal'][1],spearRank=spear and m['rank'],ready=m['ready'],
    keyGap=gap,keyPeerGap=peer,reason='armed' if series else 'outside top two',
    delay=dict(r['armed']).get(j),start=active[0][0]['t'] if active else None,
    facingError=active[0][1]['gap'] if active else None,earlyCancel=series[-1][0]['t'] if series and series[-1][1]['cancelled'] else None,expiry=series[-1][0]['t'] if j in finished else None,
    peakSwing=max((n['swing'] for w,p,n in active),default=0),
    peakReady=max(w['members'][j]['ready'] for w in rows[i:i+17]) if spear else None,
    strong=j in strong,axisGap=min((segment(n['axis'],target,spear) for w,p,n in active if n['swing']>0),default=None),
    reducedSamples=sum(n['swing']+1e-7<p['swing'] for w,p,n in active)))
  cues.append(dict(case=file.stem,squad=d['squad'],action=a['actionId'],target=r['enemy'],time=r['t'],hits=1,damage=b['amount'],
   rootGap=dist(r['root'],target),travelling=r['travelling'],ranked=ids(rank),armed=ids(armed),started=ids(started),
   finished=ids(finished),strong=ids(strong),keyWithinBodyRadius=ids(possible)))
  print(file.stem,a['actionId'],ids(armed),ids(started),ids(finished),ids(strong),ids(possible),*[round(v['displayDistance'],3) for v in members[-5:]])
save('cues.csv',cues);save('members.csv',members)
assert len(cues)==28 and len(members)==140
assert sum(bool(m['start']) for m in members)==56
assert sum(bool(m['expiry']) for m in members)==54
assert sum(m['strong'] for m in members)==54
assert all(c['finished']==c['strong'] for c in cues)
assert all(c['damage']==cues[0]['damage'] for c in cues)
for file in work.glob('*.gz'):
 shutil.copyfile(file,here/file.name)
