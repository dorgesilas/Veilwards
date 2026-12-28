"""Check paired records and reduce to review tables. Run after check.py."""
from contact import contained
import ast,csv,json,gzip,sys,math
from pathlib import Path
from math import dist
import subprocess
baseline=subprocess.check_output(['git','show','7d7d32e20f3c02670b6a751508575ab08a0074a1:evidence/P-VIS-03-P02-C09-A06/CP2/actions.csv'],text=True)
cp2={(r['key'],r['action']):r for r in csv.DictReader(baseline.splitlines())}
tag=sys.argv[1]
here=Path(__file__).parent/tag
here.mkdir(exist_ok=True)
out=Path('dist')/tag
log=(here/'checks.log').read_text().splitlines()
assert len(log)==(39 if tag in ('CP2','A07') else 37)
summary=[];actions=[];locks=[];failures=[]
for line in log[1:]:
 key,exact,rest=line.split(' ',2)
 clock,mode,role=key.split('-')
 met=ast.literal_eval(rest[rest.index('{'):])
 (u,a),(v,b)=json.load(gzip.open(out/(key+'.gz')))
 assert u==v and exact=='True'
 if not rest.startswith('[]'):failures.append(key)
 assert len(a)==len(b) and all(r['paths']==s['paths'] and r['root']==s['root'] and r['ledger']==s['ledger'] and r['step']==s['step'] for r,s in zip(a,b))
 maxBase=max(dist(m['base'],n['base']) for r,s in zip(a,b) for m,n in zip(r['members'],s['members']))
 assert maxBase==0,key
 if mode=='march':
  assert all(all(m[k]==n[k] for k in ('root','weapon','boots','visible')) for r,s in zip(a,b) for m,n in zip(r['members'],s['members']))
  assert b[-1]['root'][1]==11
 if mode=='close':assert any(r['step'] for r in b)
 if mode=='loss':assert len(b[-1]['members'])==3
 if mode in ('rear','flank','front','lock'):
  assert not any(r['ledger'] or any(m['started'] for m in r['members']) for r in b)
  if clock=='40':
   for i,r in enumerate(b):
    m=r['members'][0]
    locks.append(dict(key=key,t=round(r['t'],4),id=m.get('lock'),draw=m['draw'],yaw=m['visible'][2],x=m['root'][12],z=m['root'][14],side=m['side'],stride=m['visible'][4]))
 if mode=='lock':
  ids=[r['members'][0].get('lock') for r in b]
  assert ids[:30]==[1]*30 and ids[30:40]==[2]*10 and not any(ids[40:50]) and ids[55]==1 and ids[60]==None and ids[75]==2 and not any(ids[80:])
 if mode=='rear':assert math.cos(b[10]['members'][0]['visible'][2])<-.99
 summary.append(dict(key=key,ticks=len(b),authority=bytes(u).hex(),paths=b[-1]['paths'],hits=sum(e['event']=='hit' for r in b for e in r['ledger']),maxBase=maxBase,**met))
 for i,r in enumerate(b):
  if not r['ledger']:continue
  attack,hit,damage=r['ledger']
  assert r['target']==hit['targetId'] and r['at']==r['t']
  window=[q for q in b[i:] if q['t']<=r['t']+.9]
  armed=[];started=[];strong=[];ended=[];reasons=[];gaps=[];contact=[]
  for m in r['members']:
   j=m['id']
   samples=[(q,p) for q in window for p in q['members'] if p['id']==j and p.get('at')==r['at']]
   reasons.append(str(j)+'='+str(m.get('reason') or ('armed' if samples else 'rank')))
   if samples:armed.append(j)
   active=[(q,p) for q,p in samples if p['started']]
   if not active:
    if samples and tag in ('CP2','A07'):
     later=next((p.get('reason') for q in window for p in q['members'] if p['id']==j and p.get('reason')),None)
     reasons[-1]=str(j)+'='+str(later or 'interrupted')
    continue
   started.append(str(j)+'@'+str(round(active[0][0]['t'],4)))
   assert all(p['enemy']==r['target'] for q,p in active)
   nextTick=next((q for q in window if q['t']>active[-1][0]['t']),None)
   if nextTick and nextTick['t']>=active[-1][1]['end']:ended.append(j)
   if any(p['visible'][6]>.8 and (role!='lancer' or p['visible'][5]>.95) for q,p in active):strong.append(j)
   distances=[]
   for q,p in active:
    if p['visible'][6]<=0:continue
    x,z=next(e[1:] for e in q['enemies'] if e[0]==r['target'])
    w=p['weapon'];a1,b1=(.061,.306) if role=='vanguard' else (.415,.539)
    k=min(b1,max(a1,((x-w[12])*w[4]+(z-w[14])*w[6])/max(1e-9,w[4]**2+w[6]**2)))
    if j not in contact and contained(w,x,z,role=='lancer'):contact.append(j)
    distances.append(math.hypot(x-w[12]-k*w[4],z-w[14]-k*w[6]))
   if distances:gaps.append(str(j)+'='+str(round(min(distances),4)))
  old=cp2[key,str(attack['actionId'])]
  assert float(old['time'])==round(r['t'],4) and int(old['target'])==r['target'] and float(old['damage'])==damage['amount']
  original=sorted({p['id'] for q in a[i:] if q['t']<=r['t']+.9 for p in q['members'] if p.get('at')==r['at'] and p['started']})
  enemy=next(e[1:] for e in r['enemies'] if e[0]==r['target'])
  nearest=min(dist(m['root'][12:15:2],enemy) for m in r['members'])
  actions.append(dict(key=key,M01=original,CP2=old['started'],nearest=round(nearest,4),time=round(r['t'],4),action=attack['actionId'],target=r['target'],hits=1,damage=damage['amount'],armed=armed,started=started,ended=ended,strong=strong,contact=contact,gaps=gaps,reasons=reasons))
for name,data in [('summary',summary),('locks',locks),('actions',actions)]:
 with (here/(name+'.csv')).open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=data[0],lineterminator='\n');w.writeheader();w.writerows(data)
print('pairs',len(summary),'ticks',sum(r['ticks'] for r in summary),'actions',len(actions),'starts',sum(len(r['started']) for r in actions),'strong',sum(len(r['strong']) for r in actions),'failures',failures)
assert not failures
