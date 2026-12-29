import json,gzip,math,collections
from pathlib import Path
D=Path(__file__).parent
def rows(name):
 return map(json.loads,gzip.open(D/name,'rt'))
for tag in ('P04-C01','P04-C02'):
 pairs=collections.defaultdict(list)
 for r in rows(tag+'-links.gz'):
  pairs[r[0],r[1]].append(r[4:])
 print(tag,'role / side, upper, lower, elbow angle, maximum span')
 for k,arms in pairs.items():
  assert len(arms)==2790
  spans=[math.dist(r[3:6],r[9:12]) for r in arms]
  bounds=[(min(col),max(col)) for col in list(zip(*arms))[:3]]
  print(*k,*bounds,round(max(spans),6))
  if tag=='P04-C02':
   assert all(abs(a-.094)<.000002 for arm in arms for a in arm[:2])
   assert max(spans)<.186
def delta(a,b):
 return abs(math.remainder(a-b,math.tau))
for tag,after in [('P04-C01','P04-C02'),('mixed10','mixed5')]:
 hist=collections.Counter()
 lines=[];prior={}
 for u,v in zip(rows(tag+'-focus.gz'),rows(after+'-focus.gz'),strict=True):
  hist['total']+=1
  for k in ('t','dt','clock','mode','role','root','id','i','station','ledger','target','destination','action','snapshot','scan'):
   if u.get(k)!=v.get(k):hist['changed '+k]+=1
  key=tuple(v[k] for k in ('mode','role','clock','i'))
  last=prior.get(key);prior[key]=v
  if v.get('focus') is not None:
   hist[v['reason']]+=1
   assert v['focus']==v['target']
   if v.get('scan')!=v['focus']:hist['other scan']+=1
   if last:
    error=delta(v['yaw'],v['aim'])
    rate=19 if v['role']=='healer' else 15 if v['role']=='archer' else 17
    expected=max(0,delta(last['yaw'],v['aim'])-rate*v['dt']/1000)
    if abs(error-expected)>1e-6:hist['turn mismatch']+=1
  if delta(u['yaw'],v['yaw'])>1e-6:
   hist['different display']+=1
   if key[0]=='cross' and key[2]==40 and v.get('focus')!=None and v.get('scan')!=v['focus'] and len(lines)<3:
    lines.append([key,v['t'],v['focus'],v['scan'],u['yaw'],v['yaw'],v['aim'],v['reason']])
  if v.get('reason')=='free' and not v['active'] and v.get('scan')!=None:hist['idle scan']+=1
 print(tag,hist)
 for line in lines:print(line)
