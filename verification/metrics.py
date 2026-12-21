import json,math,statistics as st,csv,sys
from pathlib import Path
root=Path('log')
hs={'c01':'fcf4263856ff0a3d81c061e3c0d1a1a56e0a343a809c273f73c3a97cb2368bfd','p01':'918af10dc24a2426c61e72155ad79a185602744518193d7cc3c5e73f3df51f89','c05':'42429a3d044884f69118b745b3d69a30df5f977f3dcd7384c67ae46c9d84c89f'}
def rows(tag,kind):
 d=json.load(open(root/(tag+'-'+kind+'.json')))
 assert d['hash']==hs[tag]
 return d['rows']
def shift(a,b,k):
 if k=='foot':return max([math.dist(p,q)for p,q in zip(a.get('feet',[]),b.get('feet',[]))]or [0])
 if k=='forward':return (b['torso'][2]-a['torso'][2])*math.cos(a['heading'])+(b['torso'][0]-a['torso'][0])*math.sin(a['heading'])
 return math.dist(a[k],b[k])if a.get(k)and b.get(k)else 0
fields=['root','torso','weapon','foot','forward']
def quant(a):return ' '.join(f'{x:.5f}' for x in a)
def arrival():
 count=0;triples=0
 with open(root/'stops.csv','w')as f:
  w=csv.writer(f);w.writerow(['case','build','id','role','tick','carry','recovering','normalRootMedian','anchorLast','rootLast','gaitZeroAfter','offFinal',*['peak'+k for k in fields]])
  for kind in ['straight','short','long','diagonal','slope','interrupt','pursuit','archer','demo','battle']:
   builds=['p01','c01']+([] if kind in ['demo','battle']else ['c05'])
   d={k:rows(k,kind)for k in builds}
   n=len(d['p01']);count+=n;triples+=n if len(d)==3 else 0
   for tag,r in d.items():
    assert len(r)==n
    for x,y in zip(r,d['p01']):
     assert x['state']==y['state'],(kind,tag,x['i'])
     assert x['mode']=='warband-anchoring'
     for u,v in zip(x['leaders'],y['leaders']):
      for fld in ('anchor','root','off','route','speed','carry','heading','hop','ground','phase','recovery','lunge'):assert u.get(fld)==v.get(fld),(fld,kind,tag,x['i'])
    for j in range(len(r[0]['leaders'])):
     a=[t['leaders'][j]for t in r]
     for i in range(1,n-10):
      if not a[i-1]['route']or a[i]['route']:continue
      def delta(t,k):return shift(a[t-1],a[t],k)
      normal=[delta(t,'root')for t in range(1,i)if a[t]['route'] and a[t]['speed']>.09 and delta(t,'root')>0]
      peaks=[(min if k=='forward'else max)(delta(t,k)for t in range(i+1,i+10))for k in fields]
      rest=next((t-i for t in range(i,n) if a[t]['gait']==0),None)
      w.writerow([kind,tag,j,a[i]['role'],i,a[i]['carry'],a[i]['recovery'],st.median(normal or [0]),delta(i,'anchor'),delta(i,'root'),rest,math.hypot(*(a[-1]['off']or [0,0])),*peaks])
      if kind=='straight':print(kind,tag,j,i,quant([st.median(normal),delta(i,'anchor'),delta(i,'root'),*peaks]),rest)
   print(kind,n,'state, route, root, carry and phase matched')
 prior=rows('c01','prior')
 for x,y in zip(prior,rows('p01','straight')):assert x['state']==y['state'] and x['leaders']==y['leaders']
 print(count,triples,'historical match',len(prior))
def size():
 for k in ['sizes','reference']:
  for i,r in enumerate(rows('c01',k)):
   for m in r['models']:
    if m['slot'] not in (None,0)or k=='reference'and m['squadId']%2:continue
    p=m.get('parts',[{}])[0]
    print(k,i,m['squadId'],m['type'],m.get('profile','ordinary'),p.get('mesh'),p.get('geometry',m.get('headMesh')),round(m['headTop'],6),round(math.hypot(*p['matrix'][:3])/.515,4)if p else 'procedural')
 for k in ['archer','demo','battle']:
  for tag in ['p01','c01']:
   a=rows(tag,k);d=[]
   for r in a:
    ms=[m for m in r['models']if m['type']=='archer'and not m['enemy']]
    assert sum(not m['imported'] for m in ms)==4
    m=next(m for m in ms if m['slot']==None)
    assert m['profile']=='light' and m['archetype']=='hero' and m['props'][0]['region']=='body'
    d.append(m)
   p=d[0]['parts'][0]
   print(tag,k,len(d),p['geometry'],p['mesh'],max(m['draw']for m in d),max(m['error'] for m in d),max(math.dist(m['props'][i]['delta'],d[0]['props'][i]['delta']) for i in (0,1)for m in d))
arrival();size()
