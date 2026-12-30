import math,json,gzip,collections
from pathlib import Path
D=Path(__file__).parent
def read(name):return map(json.loads,gzip.open(D/f'{name}-watch.gz'))
print('# Submitted turn audit')
for name in ['P04-C02','P04-C03','mixed5']:
 groups=collections.defaultdict(list)
 dif=collections.Counter()
 err=0
 for x,y in zip(read(name),read('P04-C02'),strict=True):
  for k,v in x.items():
   if v!=y.get(k):dif[k]+=1
  groups[x['role'],x['scenario'],x['clock'],x['i']].append(x)
  err=max(err,abs(math.remainder(x['body']-x['yaw'],2*math.pi)))
 print('\n##',name,'\n')
 print('Difference counts vs C02',dict(dif),'body error',err)
 for case in ('pair','mirror','single','crowd','alternate'):
  a=[r for (role,c,clock,i),seq in groups.items() if c==case and role=='vanguard' for r in seq if r.get('neutral') and r['phase'] in ('free','complete')]
  print('\n',case,len(a),'neutral maxima',*[max((r['neutral'][j] for r in a),default=None) for j in [0,1]])
  if case=='alternate':
   print('Orders',groups['vanguard',case,40,3][-1]['orders'])
   assert all(len(seq[-1]['orders'])==3 and all(x[2] for x in seq[-1]['orders']) for (_,c,_,_),seq in groups.items() if c==case)
 print('\n|Setup|ms|Slot|Last committed|First free|Next load|Idle s|Scan|Focus sequence|Range of blade yaw|')
 print('|---'*10+'|')
 for (role,c,clock,i),seq in groups.items():
  for j,r in enumerate(seq):
   if not j or r['phase']!='complete':continue
   last=seq[j-1]
   free=[]
   for nextrow in seq[j:]:
    if nextrow['phase'] not in ['free','complete']:break
    free.append(nextrow)
   else:nextrow=None
   if role=='vanguard' and (i==3 or c=='pair' and clock==40):
    print('|','|'.join(map(str,[c,clock,i,round(last['t'],3),round(r['t'],3),round(nextrow['t'],3) if nextrow else '…',round(nextrow['t']-r['t'],3) if nextrow else '…',(r['scan'] or ['-'])[0],str(last['focus'])+' → '+str(nextrow and nextrow['focus']),'%.2f to %.2f'%(min(x['weapon'] for x in free),max(x['weapon'] for x in free))])),'|')
 if name=='P04-C02':
  print('\n### Slot 3 boundary detail\n')
  print('|Step|Frame|t|Phase|Swing|Focus|Scan|Base|Body|Blade|Hand Δ|Tip Δ|')
  print('|---'*12+'|')
  for (role,c,clock,i),seq in groups.items():
   if i!=3 or role!='vanguard' or c!='pair':continue
   for j,r in enumerate(seq):
    if r['phase']=='complete' or j+1<len(seq) and seq[j+1]['phase']=='complete' or r['phase']=='prepare' and j and seq[j-1]['phase']=='free':
     print('|','|'.join(map(str,[clock,j,round(r['t'],3),r['phase'],round(r['swing'],6),r['focus'],(r['scan'] or [None])[0],*[round(r[k],3) for k in ['base','body','weapon']],*[round(f,7) for f in r['neutral']]])),'|')
