"""Measure interruptions including the first unchanged frame on return to C06."""
from compare import *
from itertools import combinations
for clock in clocks:
 folder=Path('dist/sealed')/clock
 for role in ['vanguard','lancer']:
  for name in ['near','rest90','carryOrder','during','holdTail','fightTail','lossTail','after','rest45','reverse']:
   key=role+'-'+name
   a,b=[json.load(gzip.open(folder/(key+c+'.gz'))) for c in 'BC']
   gap=min(dist(view.pos(m),p) for r in b for p in r['peer'] for m in r['members'])
   if name=='near':assert gap>.24
   if name=='rest90' and role=='lancer':assert gap==0
   active=False;peak=0;edge=0;speed=0
   for i,(r,q) in enumerate(zip(a,b)):
    changed=any(m['root']!=n['root'] for m,n in zip(r['members'],q['members']))
    if i and (active or changed):
     dt=q['t']-b[i-1]['t']
     step=max(dist(view.pos(m),view.pos(p)) for m,p in zip(q['members'],b[i-1]['members']))
     peak=max(peak,step);speed=max(speed,step/dt)
     if active and not changed:edge=max(edge,step)
    active=changed
   assert peak<=.16
   print(clock,key,'ally',round(gap,6),'step',round(peak,6),'return',round(edge,6),'speed',round(speed,4))
