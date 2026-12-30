from pathlib import Path
import gzip,json,collections,math
d=Path(__file__).parent
def rows(name):
 return map(json.loads,gzip.open(d/(name+'.gz')))
def summary(tag):
 active={};effort=collections.defaultdict(collections.Counter);blocked=collections.defaultdict(collections.Counter)
 phase=collections.Counter();errors=[]
 for r,n,c,i,t,people,events in rows(tag):
  if not i: last={}
  for x in people:
   if x[0] in last:
    old,prior=last[x[0]]
    y=math.remainder(x[4]-old[4],math.tau)
    if prior*y<0 and min(abs(prior),abs(y))>.025:phase[x[6]]+=1
   else:y=0
   last[x[0]]=x,y
  for z in events:
   key=(r,n,c,z[1]);a=effort[r,n]
   if z[0]=='roll':
    a['opportunities']+=1
    if z[3]!='miss':a['attempts']+=1
    if z[3]=='start':active[key]=len(z[6])
    else:blocked[r,z[1]][z[3]]+=1
   if z[0]=='end':
    size=active.pop(key)
    if z[-1][0][1]>1e-8:
     a['starts']+=1;a['chains']+=size>1
    else:a['zero']+=1
 print('\n###',tag,'\n')
 print('| Role | Drill | Eligible | Attempt | Starts | With yield | Zero travel |')
 print('|---|---|---:|---:|---:|---:|---:|')
 for (r,n),a in sorted(effort.items()):
  print('|',r,'|',n,'|',a['opportunities'],'|',a['attempts'],'|',a['starts'],'|',a['chains'],'|',a['zero'],'|')
 if 'long-on' in tag:
  print('\nFinal rejection reason by member in the sustained runs\n')
  for (role,j),counts in sorted(blocked.items()):
   print('-',role,j,'·',', '.join(f'{k} {v}' for k,v in counts.most_common()))
print('# Results by drill')
for base,new in [('P04-C04','P04-C05'),('mixed7','mixed8')]:
 for tag in [base+'-ref',new+'-solo',new+'-on',new+'-long-on']:summary(tag)
