import json,gzip,math,sys
from pathlib import Path
exec(Path('evidence/P-VIS-03-P02-C03/verify.py').read_text().split('def stats')[0])
def local(m):
 w=m['weapon']; r=m['root']
 return [sum(r[j*4+i]*(w[k*4+i]-(r[12+i] if k==3 else 0)) for i in range(3)) for k in range(4) for j in range(3)]
def check(a,b,spear):
 peak=loss=rot=bad=diff=changed=0
 min_clear=10;min_peer=10;low=10
 mapping=[{},{}]
 for i,(r,q) in enumerate(zip(a,b)):
  if 'members' not in q:continue
  for k,row in enumerate((r,q)):
   for m in row['members']:
    c=m['stroke']
    if c:
     d=mapping[k].setdefault(tuple(c[:2]),{})
     v=d.setdefault(m['id'],[round(c[2],5),None,0])
     if c[3] and not v[1]:v[1]=row['t']
     v[2]=max(v[2],round(m['swing'],5))
  for m,n in zip(r['members'],q['members']):
   if m['boots']!=n['boots']:
    bad+=any(blocked or not .00398<=h<=.0261 for blocked,h in n['feet'])
   if n['root']!=m['root']:changed+=1
   if i and 'members' in b[i-1]:
    old=next((x for x in b[i-1]['members'] if x['id']==n['id']),None)
    if old:peak=max(peak,dist(pos(n),pos(old)))
   for u,v in zip(r['members'],q['members']):
    if v==n:continue
    clearance=shaft(n,v,spear)
    if clearance<shaft(m,u,spear)-1e-6:
     min_clear=min(min_clear,clearance)
     if spear and n['ready']>.99:low=min(low,clearance)
    if dist(pos(n),pos(v))<dist(pos(m),pos(u))-1e-6:min_peer=min(min_peer,dist(pos(n),pos(v)))
   if n['stroke'] and n['stroke'][3]:
    match=next((x for x in r['members'] if x['stroke'] and x['stroke'][:2]==n['stroke'][:2] and abs(x['stroke'][2]-n['stroke'][2])<1e-6),None)
    if match and abs(match['swing']-n['swing'])<1e-6 and abs(match['ready']-n['ready'])<1e-6:
     rot=max(rot,max(abs(x-y) for x,y in zip(local(match),local(n))))
    if match and n['swing']>.8 and match['swing']>.8:
     def tip(x):
      w=x['weapon'];return dist(x['stroke'][4:6],[w[12]+w[4]*(.54 if spear else .306),w[14]+w[6]*(.54 if spear else .306)])
     loss=max(loss,tip(n)-tip(match))
 def summary(d):return {k:sorted(v.values()) for k,v in d.items()}
 return [changed,bad,round(peak,4),round(min_peer,4),round(min_clear,5),round(low,5),round(loss,5),round(rot,7),summary(mapping[0])==summary(mapping[1]),mapping[0]==mapping[1]]
for f in sorted(Path('dist/pre').glob('*.gz')):
 a,b=json.load(gzip.open(f))
 print(f.stem,*check(a,b,'lancer' in f.name),flush=True)
