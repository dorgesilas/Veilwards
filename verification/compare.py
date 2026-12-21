import json,math,statistics,csv
from pathlib import Path
d=Path('log')
read=lambda b,k:json.loads((d/(b+'-'+k+'.json')).read_text())['rows']
with (d/'arrival.csv').open('w')as f:
 out=csv.writer(f)
 out.writerow('build tick actor anchorZ velocity route offsetZ carry recovering ground lunge rootZ gait phase lean hop torsoY torsoZ foot1Z foot2Z propZ'.split())
 for b in ('c05','p01','c01'):
  r=read(b,'straight')
  for x in r:
   if not 113<=x['i']<=150:continue
   for u in x['leaders']:
    out.writerow([b,x['i'],u['role'],u['anchor'][1],u['speed'],u['route'],u['off'][1],u.get('carry'),u['recovery'],u['ground'],u['lunge'],u['root'][2],u['gait'],u['phase'],u.get('lean'),u['hop'],*u['torso'][1:],*[a[2]for a in u.get('feet',[[0,0,None]]*2)],(u.get('weapon')or [None]*3)[2]])
  print(b,'rest offsets at', [next(y['i'] for y in r if y['i']>arrival and y['leaders'][j]['off']==[0,0]) for j,arrival in enumerate([125,120,119,125,120])])
  for j in [0,1,2,3,4]:
   a=[x['leaders'][j]for x in r]
   i=next(i for i in range(1,len(a))if a[i-1]['route']and not a[i]['route'])
   print(b,j,i,'torso vector',*[round(x-y,6)for x,y in zip(a[i+1]['torso'],a[i]['torso'])])
for b in ('p01','c01'):
 print('pursuit',b,[(x['i'],x['leaders'][0]['route'],x['leaders'][0].get('carry'),x['leaders'][0]['lunge'])for x in read(b,'pursuit')if x['leaders'][0]['swing']>.9])
print('floors',sorted(set(round(v['ground'],3)for x in read('c01','slope')for v in x['leaders'])))
for k in ('archer','demo','battle'):
 for a,b in zip(read('p01',k),read('c01',k)):
  for u,v in zip(a['models'],b['models']):
   if u['type']=='archer':
    for key in ('profile','root','x','y','z','heading','draw','hand','props','parts'):
     assert u.get(key)==v.get(key),(k,key,a['i'])
 print('exact Archer replay',k)
