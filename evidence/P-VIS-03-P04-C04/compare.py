import json,sys,ast,collections
from pathlib import Path
root=Path('dist')
D=Path('evidence/P-VIS-03-P04-C04')
for baseline,tag,slot in [('P04-C03','disabled7',0),('P04-C03','P04-C04',0),('mixed5','mixed7',2)]:
 def rows(base):
  return map(json.loads,(root/(base+'-recovery')).open())
 n=collections.Counter()
 sample={}
 for a,b in zip(rows(baseline),rows(tag),strict=True):
  x,y=a.pop('rows'),b.pop('rows')
  assert a==b
  for u,v in zip(x,y,strict=True):
   n['total']+=1
   for k in ['station','root','swing','target','phase','ready']:
    if u.get(k)!=v.get(k):n[k]+=1
   if u['display'][:3]!=v['display'][:3]:n['translated']+=1
   if u['display'][3]!=v['display'][3]:n['yaw']+=1
   elif u['arms']==v['arms'] and u['weapon']==v['weapon']:n['unchanged']+=1
  if a['mode']=='rank':sample[a['role'],a['clock'],a['ms']]=y
 print(tag,n)
 for c in (20,40,9):
  val=min(rows[slot]['raw'] for (role,clock,t),rows in sample.items() if role=='vanguard' and c==clock and 480<=t<=600)
  print(c,val);assert val>=1.23
 def guard(start,end):
  return [rows[3]['guard'] for (role,c,t),rows in sample.items() if role=='lancer' and c==40 and start<=t<=end]
 if slot==2:assert min(guard(2520,2680))==1
 else:assert min(guard(360,400))==0 and max(guard(440,600))<=.38
 if tag=='disabled7':assert not any(n[k] for k in ('station','root','swing','target','translated','ready'))
 else:assert not any(n[k] for k in ('root','swing','target','ready')) and n['station']==n['translated']
for r in map(json.loads,(D/'recovery.jsonl').open()):
 assert r['maxAngle']<=37.5 and r['maxStep']<.16 and r['maxReturn']<=.85 and r['late']<.001 and r['expanded']>0
lines=(D/'mixed7-guards.txt').read_text().splitlines()
assert len(lines)==8
for line in lines:
 m=ast.literal_eval(line[line.index('{'):])
 assert m['peer']>.19 and m['weapon']>.07 and m['lowered']>.15 and m['boot']>.05
 assert m['step']<=.16 and m['ground']==0 and m['plant']<1e-6
print('Guard and recovery thresholds passed')
