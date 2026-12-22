from pathlib import Path
import json,math,csv,statistics as st
d=Path('log')
def read(tag,kind):return json.loads((d/f'{tag}-{kind}.json').read_text())['rows']
def delta(x,y):return [b-a for a,b in zip(x,y)]
def norm(v):return math.hypot(*v)
def analyze():
 count=0
 with open(d/'steps.csv','w') as file,open(d/'peaks.csv','w') as pe:
  w=csv.writer(file);p=csv.writer(pe)
  w.writerow('case version role tick end dt reason recovery gait offZ heading phaseStep marker forward lateral vertical length pixels peerRelative bannerRelative'.split())
  p.writerow('case version role end recoveryLast marker window peakTick peak peakPixels'.split())
  for case in ['straight','hz30','uneven','repeat','short','long','diagonal','slope','interrupt','pursuit','archer','demo','battle']:
   a,b=[read(t,case) for t in ('c01','c02')]
   assert len(a)==len(b);count+=len(a)
   for x,y in zip(a,b):
    assert x['i']==y['i'] and x['state']==y['state'],(case,x['i'])
    for u,v in zip(x['leaders'],y['leaders']):
     for key in ('anchor','speed','heading','off','root','carry','ground','route','recovery','hop','gait','lunge','anchorPhase','followers'):
      assert u.get(key)==v.get(key),(case,x['i'],key)
     for key in ('peer','banner'):assert u['marks'].get(key)==v['marks'].get(key)
   print(case,len(a),'matched')
   for tag,data in zip(('c01','c02'),(a,b)):
    for j in range(len(data[0]['leaders'])):
     r=[q['leaders'][j]for q in data]
     for i in range(1,len(r)):
      if not r[i-1]['route']or r[i]['route']:continue
      end=data[i]['i'];role=r[i]['role']
      recovery=i
      while recovery+1<len(r) and r[recovery]['recovery']:recovery+=1
      steps={}
      for t in range(max(1,i-14),min(len(r),max(recovery+9,i+12))):
       x,y=r[t-1:t+1];k=data[t]['i']
       h=y['heading'];sn,cs=math.sin(h),math.cos(h)
       ph=math.remainder(y['phase']-x['phase'],math.tau)
       for name,v in y['marks'].items():
        if not v or not x['marks'].get(name):continue
        dx,dy,dz=delta(x['marks'][name],v)
        z=dz*cs+dx*sn;side=dx*cs-dz*sn
        dist=math.dist(x['marks'][name],v)
        px=math.dist(x['pixels'][name],y['pixels'][name])
        def rel(key):
         if x['marks'].get(key) and y['marks'].get(key):return math.dist(delta(x['marks'][key],x['marks'][name]),delta(y['marks'][key],v))
        w.writerow([case,tag,role,k,end,data[t]['dt'],y['reason'],y['recovery'],y['gait'],y['off'][1],h,ph,name,z,side,dy,dist,px,rel('peer'),rel('banner')])
        steps.setdefault(name,[]).append((t,k,dist,px))
      for name,series in steps.items():
       for label,lo,hi in [('transition',i,i+1),('old',i+1,i+10),('full',i,max(recovery+6,i+10))]:
        subset=[q for q in series if lo<=q[0]<hi]
        if not subset:continue
        _,k,m,_=max(subset,key=lambda q:q[2])
        p.writerow([case,tag,role,end,data[recovery]['i'],name,label,k,m,max(r[3]for r in subset)])
      if case in ('straight','hz30','uneven'):
       x,y=r[i-1:i+1]
       print(tag,role,end,data[recovery]['i'],y['reason'],*[round(v,6) for v in (math.remainder(y['phase']-x['phase'],math.tau),*[math.dist(x['marks'][k],y['marks'][k])for k in ('root','torso','head','left','right','grip','tip','peer','banner')])])
 print('total matched',count)
 for a,b in zip(read('c01','straight'),read('c02','old')):
  assert a['state']==b['state'] and a['leaders']==b['leaders']
 print('C01 historical replay exact')
 for key in ['archer','battle','demo']:
  rows=read('c02',key)
  for x in rows:
   arch=[m for m in x['models'] if m['type']=='archer' and m['slot']!=None and m['archetype']=='hero']
   assert len(arch)==4 and all(m['imported'] and m['parts'][0]['hash']==-2089541573 and len(m['props'])==2 for m in arch)
  print('four hooded archers',key,len(rows))
if __name__=='__main__':analyze()
