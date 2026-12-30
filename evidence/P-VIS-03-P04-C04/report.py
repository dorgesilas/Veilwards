import gzip,json,math,collections,statistics
from pathlib import Path
D=Path(__file__).parent
def load(tag):return map(json.loads,gzip.open(D/(tag+'.gz')))
def deg(x):return round(math.degrees(abs(math.remainder(x,math.tau))),4)
def points(x):return x[1:3]
def pct(a):return [round(statistics.median(a),5),round(sorted(a)[math.ceil(len(a)*.95)-1],5),round(max(a),5)]
for ref,tag in [('P04-C03ref','P04-C04on'),('mixed5ref','mixed7on')]:
 counts=collections.defaultdict(collections.Counter);prev={};keys={};seen=set();overlap=0;diff=0
 samples=collections.defaultdict(list);witness={};delta={};reversals=collections.Counter();st={};turns=[]
 for u,v in zip(load(ref),load(tag),strict=True):
  role,name,clock,i,t,rows,logs=v
  assert u[:5]==v[:5]
  for a,r in zip(u[5],rows,strict=True):
   j=r[0];assert j==a[0]
   captain=j==4 and tag.startswith('P04')
   k=role,name,clock,j
   if i==0:prev.pop(k,None);delta.pop(k,None)
   samples['submission error deg'].append(deg(r[3]-r[4]))
   if math.dist(points(a),points(r))>2e-6:diff+=1
   if r[13]:
    samples['placed root radius'].append(math.hypot(r[1]-{'archer':4,'lancer':10,'vanguard':7}[role],r[2]-5) if name not in ('rush','ridge','retarget') else 0)
    for y in rows:
     if y!=r:samples['pair distance'].append(math.dist(points(r),points(y)))
   if k in prev:
    old=prev[k]
    if r[13] or old[1][13]:samples['frame displacement'].append(math.dist(points(old[1]),points(r)))
    for index,p in enumerate((a,r)):
     d=math.remainder(p[4]-old[index][4],math.tau)
     if k in delta and d*delta[k][index]<0 and min(abs(d),abs(delta[k][index]))>.025:
      reversals[index]+=1
      if index==0 and captain and role not in witness:witness[role]=[name,clock,j,i,t,delta[k][index],d]
      if index and (r[12] or old[index][12]):turns.append([k,i,round(t,3),p[6],round(d,3)])
    delta[k]=[math.remainder(p[4]-old[l][4],math.tau) for l,p in enumerate([a,r])]
   prev[k]=(a,r)
   if r[6] in ('stroke','primary','draw','bow return','stroke return') and r[8]!=None:
    offset=0 if captain or role=='archer' else (.028 if role=='lancer' else -.30)+r[16]
    if name not in ['rush','loss','ridge'] and (r[6]=='stroke' and r[21]>.55 or r[6]=='primary' and any(q[0]==j and q[2]=='plant' for q in logs) or r[6]=='bow return'):
     for index,p in enumerate([a,r]):
      samples[f'{role} body {index}'].append(deg(p[4]-p[8]-offset))
      if role!='archer' and math.hypot(p[17],p[19])>.1:samples[f'{role} blade {index}'].append(deg(p[5]-p[8]))
   if name=='pair' and clock==50 and j==3 and role=='vanguard' and tag.startswith('P04') and i in (10,11,18,39,40,43):
    print('slot3',round(t,2),r[6],r[7],r[9],*[round(v,3) for v in r[4:6]])
  for j,seq,what,*data in logs:
   c=counts[role];c[what]+=1
   key=role,name,clock,j,seq
   if what in ('finish','plant','blocked'):
    x,z=st.pop(key)
    # Endpoints are local, compare stationary cases only.
    if name not in ('rush','ridge','retarget'):samples['net '+what].append(math.hypot(x-data[0],z-data[1]))
   elif what!='completed':
    assert key not in seen,key
    seen.add(key);c['rolls']+=1
    if what!='miss':
     c['success']+=1;assert .25<=data[1]<=.4
     if role=='archer':assert data[0]!=3
     samples['requested'].append(data[1])
    if what=='start':st[key]=data[2:4]
    k=role,name,j,seq
    if k in keys:overlap+=1;assert keys[k]==data[:2]
    keys[k]=data[:2]
 print(tag,'rows',len(seen),'shared identical draws',overlap,'translations',diff,'outstanding',len(st))
 for k,v in counts.items():print(k,dict(v))
 print('yaw reversals',reversals,'baseline examples',witness,'touching active step',turns[:12],len(turns))
 for k,x in samples.items():print(k,len(x),round(min(x),6),pct(x))
print('Command trials')
delays=[];handoff=[]
for row in map(json.loads,(D/'commands.jsonl').open()):
 s=row['timeline'];name=row['name'];send=row['send'];q=s[1]
 def first(pred):
  return next((round((p[1]-send)*1000) for p in s[2:] if pred(p)),None)
 end=first(lambda p:not p[13])
 root=first(lambda p:math.dist(p[2:4],q[2:4])>1e-7)
 visible=first(lambda p:p[1]-send>(end or 0)/1000+1e-6 and math.dist(p[11:13],s[1+(end or 0)//25][11:13])>1e-7)
 onset=first(lambda p:p[8]!=q[8])
 print(name,row['lag'],row['accepted'],round(send,3),q[15],root,end,visible,onset)
 if name in ('march','back','attack'):
  assert all(row['accepted']) and q[13]
  delays.append(end)
  if name!='attack':handoff.append(visible)
 if name.endswith('Prep'):
  assert onset==end and s[1+end//25][15]>0
 if name in ('block','stop'):assert abs(s[2][15]-q[15])<1e-6
print('end ms',pct(delays),'next visible motion ms',pct(handoff))
