import json,math,sys
from pathlib import Path
def rows(name):
 for l in Path('log',name+'.jsonl').open():yield json.loads(l)
def check(a,b,reg=False):
 stats=dict(frames=0,authority=0,flags=0,body=0,other=0,archer=0,grip=0,ground=1)
 for (i,state,f,models),(j,new,g,units) in zip(rows(a),rows(b)):
  assert i==j and len(models)==len(units)
  stats['frames']+=1
  stats['authority']+=state!=new
  stats['flags']+=f!=g
  for p,q in zip(models,units):
   stats['grip']=max(stats['grip'],q['error'])
   if q['type']=='lancer':stats['ground']=min(stats['ground'],q['props'][0][1])
   if any(p[k]!=q[k] for k in ['id','slot','root','heading','phase','gait','feet','body','swing','draw']):stats['body']+=1
   if reg or q['slot']!=None:
    if q['type']=='lancer' and not reg:
     stats['other']+=p['hash']!=q['hash']
    else:stats['other']+=p!=q
   if q['type']=='archer':stats['archer']+=([x[2] for x in p['props']]!=[x[2] for x in q['props']]) or any(p[k]!=q[k] for k in ['hand','bow','released'])
 print(a,b,stats)
def report(name):
 counts={}
 for i,s,f,models in rows(name):
  for p in models:
   if p['type']!='lancer':continue
   key='captain' if p['slot']==None else 'member'
   c=counts.setdefault(key,[0,0,0,0,1,0])
   if p['ready']==1 and p['swing']==0:c[0]+=1
   if p['swing']>.1:
    c[1+(p['ready']==0)+(0<p['ready']<1)*2]+=1
   c[4]=min(c[4],p['props'][0][1])
   c[5]=max(c[5],p['error'])
 print(name,counts)
check('old-base','new-base')
for k in sys.argv[1:]:report(k)
