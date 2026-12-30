import gzip,json,math,statistics
from pathlib import Path
from collections import defaultdict
D=Path(__file__).parent
def rows(v):
 return list(map(json.loads,gzip.open(D/f'P04-C0{v}-points.gz')))
a,b=rows(2),rows(3)
assert gzip.open(D/'P04-C02-kael.gz').read()==gzip.open(D/'P04-C03-kael.gz').read()
print('Peak submitted grip delta',max(math.dist(i['c'],j['c']) for x,y in zip(a,b,strict=True) for i,j in zip(x['arms'],y['arms'])))
for x,y in zip(a,b):
 assert {k:v for k,v in x.items() if k!='arms'}=={k:v for k,v in y.items() if k!='arms'}
 for i,j in zip(x['arms'],y['arms']):
  assert i['authored']==j['authored'] and math.dist(i['c'],j['c'])<=.000002
  if x['role']=='lancer':assert i==j
def report(v,rows):
 groups=defaultdict(list)
 prev={}
 for r in rows:
  role=r['role']
  width=dict(vanguard=.063,lancer=.063,healer=.056,archer=.053)[role]
  for i,arm in enumerate(r['arms']):
   a,b,c=[arm[k] for k in 'abc']
   key=(r['pass'],i)
   t,p=prev.get(key,(0,arm))
   prev[key]=r['t'],arm
   delta=max(abs(arm[k]-p[k]) for k in ['upper','fore'])
   vals=(abs(b[0])-width,b[1]-a[1],r['t']-t,'%d/%.3f'%(r['pass'],r['t']),arm['upper'],arm['fore'],math.dist(a,c),delta,math.dist(b,p['b']),arm['bend'],math.dist(arm['authored'],b))
   for phase in ['ALL',r['phase']]:
    groups[role,'LR'[i],phase].append(vals)
 print('\n## C0%d\n'%v)
 print('|Role|Side|Phase|n|Wide peak @ pass/s|High peak @ pass/s|Wide > .040 s|Above shoulder s|Upper range|Fore range|Reach|Link step|Elbow step|Bend °|Mean caller miss|.094 misses / links|')
 print('|---'*16+'|')
 for (role,side,phase),g in sorted(groups.items()):
  cols=list(zip(*g))
  def ran(i):return '%.5f–%.5f'%(min(cols[i]),max(cols[i]))
  def peak(i):
   r=max(g,key=lambda r:r[i])
   return '%.5f @ %s'%(r[i],r[3])
  def time(i,lim):return '%.3f'%sum(r[2] for r in g if r[i]>lim)
  lengths=cols[4]+cols[5]
  misses=sum(abs(x-.094)>2e-6 for x in lengths)
  if phase=='ALL':assert len(g)==2790
  if v==2 or role=='lancer':assert misses==0 and max(cols[6])<.186
  assert min(lengths)>=.074-2e-6 and max(lengths)<=.098+2e-6 and max(cols[6])<=.188+2e-6
  print('|','|'.join(map(str,[role,side,phase,len(g),peak(0),peak(1),time(0,.04),time(1,0),ran(4),ran(5),'%.6f'%max(cols[6]),peak(7),peak(8),ran(9),'%.5f'%statistics.mean(cols[10]),f'{misses}/{len(lengths)}'])),'|')
report(2,a)
report(3,b)
