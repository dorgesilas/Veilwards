from pathlib import Path
import gzip,math,json,collections,statistics
d=Path(__file__).parent
for tag in ['P04-C04on','mixed7on']:
 data=collections.defaultdict(list)
 start={}
 for role,n,c,i,t,rows,logs in map(json.loads,gzip.open(d/(tag+'.gz'))):
  for r in rows:
   if r[13]:
    assert all(math.dist(r[1:3],v[1:3])>=.28 for v in rows if r!=v)
  for slot,seq,reason,*x in logs:
   k=(role,n,c,slot,seq)
   if reason=='completed':continue
   if reason in ['finish','plant','blocked']:
    a=start.pop(k)
    if n not in ('rush','ridge','retarget'):data[role,reason].append(math.dist(a,x[:2]))
   elif reason!='miss':
    data[role,'request'].append(x[1])
    if reason=='start':start[k]=x[2:4]
 assert not start
 print(tag,'stationary trials for net displacements, all for requests')
 for k,v in sorted(data.items()):print(*k,len(v),*[round(x,5) for x in (min(v),statistics.median(v),max(v))])
for row in map(json.loads,open(d/'P04-C04-extended.jsonl')):
 if row['name'].endswith('Prep'):
  t=row['timeline']
  i=next(i for i in range(2,len(t)) if not t[i][13])
  print(row['name'],round(t[i][1],4),t[i-1][15],t[i][15],t[i][16])
