import gzip,math,json
from pathlib import Path
d=Path(__file__).parent
for tag in ['P04-C05-solo','P04-C05-on','mixed8-solo','mixed8-on','mixed8-long-on','P04-C05-long-on']:
 active={}
 for role,n,c,i,t,body,logs in map(json.loads,gzip.open(d/(tag+'.gz'))):
  for l in logs:
   k=role,n,c,l[1]
   if l[0]=='roll' and l[3]=='start':active[k]=[t,None,0,l[6]]
   if l[0]=='end':active.pop(k)
  for x in body:
   k=role,n,c,x[0]
   if k not in active:continue
   q=active[k]
   if q[1]:q[2]+=math.dist(q[1],x[1:3])
   q[1]=x[1:3]
   q[4:]=[t-q[0]]
 for k,v in active.items():
  print(tag,k,'requested plan',v[3],'displayed travel',round(v[2],5),'sampled seconds',round(v[4],4))
