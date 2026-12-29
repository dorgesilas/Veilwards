"""Summarize differential tests. Keep full moving differences visible."""
import json, hashlib, gzip, csv
from pathlib import Path
out=Path('evidence/P-VIS-03-P03-C03')
out.mkdir(parents=True,exist_ok=True)
def raw(tag,name):
 return Path('dist',tag+'-'+name+'.json').read_bytes()
def pair(name):
 return [json.loads(raw('P03-C0'+n,name)) for n in '23']
def digest(x):
 return hashlib.sha256(x).hexdigest()
def save(name,data):
 (out/name).write_text(json.dumps(data,indent=1)+'\n')
for name in ['motion','rows']:
 assert raw('forced',name)==raw('P03-C03',name)
a,b=pair('motion')
assert all(o['ok'] for r in a+b for o in r['orders'])
save('orders.json',{'C02':a,'C03':b})
traces=pair('rows')
assert traces[0][:42]==traces[1][:42] and a[:42]==b[:42]
with gzip.open(out/'onset.csv.gz','wt') as f:
 w=csv.writer(f)
 w.writerow(['build','role','clock','mode','ms','x','z','heading','turnProgress','moveVelocity','route','occupancy']+
 [str(i)+'_'+k for i in range(5) for k in ('yaw','bodyX','bodyZ','ground','leftX','leftZ','rightX','rightZ')])
 for tag,runs in zip(['C02','C03'],traces):
  for role,clock,mode,rows in runs:
   for row in rows:
    if row[0]<=1100 or mode in ('brake','redirect') and 1500<=row[0]<=4550:
     w.writerow([tag,role,clock,mode]+[round(x,7) if isinstance(x,float) else x for x in row])
checks=[]
for x,y in zip(*pair('drills')):
 if x['role']!='archer' or x['mode'] not in ['march','ridge']:assert x==y
 checks.append([x['role'],x['clock'],x['mode'],x['digest']==y['digest'],x['hash']==y['hash'],x['shots']==y['shots']])
save('drills.json',checks)
archers=[]
for (m,t,x),(n,u,y) in zip(*pair('archer')):
 assert (m,t)==(n,u)
 assert all(x[k]==y[k] for k in ['releases','cues','interrupt','orders','paths'])
 archers.append(dict(mode=m,clock=t,exact=x['hash']==y['hash'],before=x['hash'],**y))
save('archer.json',archers)
print('Archer',len(archers),sum(r['exact'] for r in archers),sum(len(r['releases']) for r in archers),sum(len(r['cues']) for r in archers),max(r['err'] for r in archers))
hs=[json.loads(r) for r in Path('dist/heals.jsonl').read_text().splitlines()]
assert len(hs)==39
for r in hs:
 name=r['mode']+str(r['clock'])
 x,y=[raw(tag,name) for tag in ['P03-C02','P03-C03']]
 assert x==y,name
 r['pairedSHA256']=digest(x)
 for h in r['heals']:
  if h[1]['source']=='mira-additional-healing':continue
  attempts=[s[2] for s in r['starts'] if s[0]==h[1]['actionId']]
  assert attempts and len(set(attempts))==len(attempts)
(out/'heals.jsonl').write_text(''.join(json.dumps(r,separators=(',',':'))+'\n' for r in hs))
print('Heal',sum(len(r['heals']) for r in hs),{k:sum(r['stats'][k] for r in hs) for k in hs[0]['stats']},max(r['gap'] for r in hs))
print('Motion samples',*[sum(len(q[-1]) for q in runs) for runs in traces])
for r in [*a,*b]:
 if r['role'] in ['healer','archer'] and r['mode'] in ['aligned','right','reverse','redirect','brake']:
  print(r['role'],r['clock'],r['mode'],[(o['root'],o['body'],o['boot'],o['body01']) for o in r['orders']])
