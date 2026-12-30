import gzip,json,math,statistics,collections
from pathlib import Path
D=Path(__file__).parent
def rows(tag):return map(json.loads,gzip.open(D/(tag+'.gz')))
def fmt(data):
 if not data:return '—'
 return ' / '.join(f'{v:.4f}' for v in [min(data),statistics.median(data),max(data)])
def reasons(x):return ', '.join(k+' '+str(v) for k,v in x.most_common()) or '—'
def analyze(tag,baseline):
 stats={}
 for role in ['vanguard','lancer','archer']:
  stats[role]=[collections.Counter(),collections.Counter(),collections.Counter(),[],[],[],collections.Counter(),collections.Counter()]
 active={};used=set();prev={};gaps=[];rev=collections.Counter();shared={};sharedN=0;simul=[];small=[];turn=collections.Counter()
 for v,ref in zip(rows(tag),rows(baseline),strict=True):
  assert v[:5]==ref[:5]
  role,name,clock,i,t,body,logs=v
  group=(role,name,clock)
  count,reject,stop,travel,seconds,passive,slots,rolls=stats[role]
  if i==0:prev={}
  for x,y in zip(body,ref[5],strict=True):
   j=x[0];assert j==y[0]
   if x[13]:
    for z,w in zip(body,ref[5]):
     if x==z:continue
     gap=math.dist(x[1:3],z[1:3]);base=math.dist(y[1:3],w[1:3])
     gaps.append(gap)
     if gap<.28 and gap+1e-5<base:small.append((gap,base,role,name,clock,i,j,z[0]))
   if j in prev:
    p,d=prev[j]
    dx=math.remainder(x[4]-p[4],math.tau)
    if dx*d<0 and min(abs(dx),abs(d))>.025:
     rev[x[6]]+=1
     if min(abs(dx),abs(d))>.2:turn[x[6]]+=1
   else:dx=0
   prev[j]=(x,dx)
  for l in logs:
   k=(*group,l[1])
   if l[0]=='complete':count['complete']+=1;continue
   if l[0]=='roll':
    _,slot,seq,result,direction,length,links,busy=l
    ident=(*k,seq)
    assert ident not in used,ident
    used.add(ident)
    key=(role,name,slot,seq)
    if key in shared:
     sharedN+=1;assert shared[key]==(direction,length)
    shared[key]=(direction,length)
    count['eligible']+=1
    if result=='miss':continue
    rolls[slot]+=1;count['attempt']+=1
    if 'ref' not in tag:assert .15<=length<=.25 and (role!='archer' or direction!=3)
    if result!='start':reject[result]+=1;continue
    assert k not in active
    active[k]=(links,length,busy)
   if l[0]=='end':
    links,length,busy=active.pop(k)
    why,duration,parts=l[2:]
    if parts[0][1]<1e-8:reject['zero travel']+=1;continue
    count['start']+=1;slots[l[1]]+=1
    count[len(links)]+=1
    count['short']+=links[0][1]<length-1e-6
    if busy:simul.append((*group,i,l[1]))
    travel.append(parts[0][1]);seconds.append(duration)
    if why=='finish':count['finish']+=1
    else:stop[why]+=1
    for p,q in zip(parts[1:],links[1:],strict=True):
     assert p[1]>0 and q[2]!='plant'
     passive.append(p[1]);count['recovery']+=q[2]=='recover'
 for k in active:stats[k[0]][0]['pending']+=1
 for role,(a,b,c,d,e,f,h,k) in stats.items():
  total=a['start']
  assert total+sum(b.values())+a['pending']==a['attempt']
  assert total==a['finish']+sum(c.values())
  rates=' / '.join(f'{100*total/a[s]:.1f}%' if a[s] else '—' for s in ('eligible','attempt'))
  summary.append([tag,role,a['complete'],a['eligible'],a['attempt'],a[1],a[2]+a[3],a[3],a['short'],a['finish'],sum(c.values()),a['pending'],len(f),a['recovery'],rates])
  detail.append([tag,role,reasons(b),reasons(c),fmt(d),fmt(e),fmt(f)])
  if 'long' in tag:long.append([tag,role,sorted(k.items()),sorted(h.items())])
 other.append([tag,sharedN,len(simul),round(min(gaps),6) if gaps else '—',len(small),reasons(rev),reasons(turn)])
 if small:print(tag,sorted(small)[:3],file=note)
summary=[];detail=[];long=[];other=[]
note=(D/'spacing.txt').open('w')
for ref,new in [('P04-C04','P04-C05'),('mixed7','mixed8')]:
 a=ref+'-ref'
 for tag in [a]+[new+'-'+s for s in ['zero','forty','solo','on']]:analyze(tag,a)
 if (D/(new+'-long-on.gz')).exists():
  for tag in [ref+'-long-ref',new+'-long-on']:analyze(tag,ref+'-long-ref')
def table(headers,records):
 print('| '+' | '.join(headers.split('/'))+' |')
 print('|'+len(headers.split('/'))*'---|')
 for line in records:print('| '+' | '.join(map(str,line))+' |')
 print()
print('# Matched outcomes\n\nRef is C04. Zero and forty set C05 probability. Solo disables recruitment at 100%. On uses all C05 defaults. Long is a separate 45 s pair and 45 s crowd per role. Mixed tags are regiment fixtures. Starts require measured travel. Open reservations at the recording boundary are reported as pending. Rescue includes triples. Short counts planned shortening. Rates are starts per eligible completion and per attempted move.\n')
table('Run/Role/Completed/Eligible/Attempt/Direct/Rescue/Triple/Short/Finish/Interrupted/Pending/Passive/In recovery/Rates',summary)
print('## Rejections and movement\n\nEach distribution gives minimum, median and maximum. Durations include interrupted travel.\n')
table('Run/Role/Rejected/Stopped/Initiator tiles/Seconds/Passive tiles',detail)
print('## Submitted poses\n\nShared counts repeated action identities across clocks. Concurrent counts starts with another reservation. Gap is minimum displayed center spacing with a placed member. Smaller counts directed pairs below .28 and smaller than the C04 sample by more than .00001. Sign changes require two consecutive opposite turns above .025 rad or .20 rad.\n')
table('Run/Shared/Concurrent/Gap/Smaller/Sign changes/Large changes',other)
print('## Long fight by member\n')
table('Run/Role/Slot and attempts/Slot and starts',long)
