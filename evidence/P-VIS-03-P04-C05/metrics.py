from pathlib import Path
import collections,statistics,math,json
D=Path(__file__).parent
def read(tag):return list(map(json.loads,(D/(tag+'.jsonl')).open()))
def stats(a):return ' / '.join(f'{x:.2f}' for x in (statistics.median(a),sorted(a)[math.ceil(.95*len(a))-1],max(a)))
def error(x,y):return abs(math.degrees(math.remainder(x-y,math.tau)))
print('## Independent submission check\n\n| Build | Role and beat | Samples | Placed | Body error, degrees | Weapon error, degrees |')
print('|---|---|---:|---:|---|---|')
for tag in ['P04-C04','P04-C05']:
 r=read(tag+'-bearings')
 if tag=='P04-C04':base=r
 assert [a[:5] for a in r]==[a[:5] for a in base]
 rows=collections.defaultdict(list)
 for a in r:rows[a[0],a[4] or ('captain' if a[1]==4 else 'troop')].append(a)
 for (role,v),group in rows.items():
  body=[error(a[5],a[6]) for a in group]
  blade=[error(a[5],a[7]) for a in group]
  print('|',tag,'|',role,v,'|',len(group),'|',sum(a[8] for a in group),'|',stats(body),'|',stats(blade),'|')
print('\nValues are absolute horizontal angle to the recipient at the submitted chest, median / p95 / maximum. Samples include each release and frames above .63 captain extension or .60 troop swing. Blade and spear directions use the long axis. Bow direction runs from the nock to the grip. A held upright weapon can have a poorly conditioned horizontal projection. Aimed sword strokes include their authored offset.\n')
for trial in ['ordinary','longest']:
 delay=[];motion=[]
 print('##',trial,'Command handoff in ms\n')
 print('| Trial | Issue s | Left | Acceptance | Root translation | Step ended | First movement along order | Next attack |')
 print('|---|---:|---:|---|---:|---:|---:|---:|')
 for r in read('P04-C05-'+trial):
  t=r['send'];q=r['timeline'][1];a=r['timeline'][2:];name=r['name']
  def find(fn):
   return next((round(1000*(x[1]-t)) for x in a if fn(x)),'–')
  root=find(lambda x:math.dist(x[2:4],q[2:4])>1e-7)
  end=find(lambda x:not x[13]) if q[13] else '–'
  onset=find(lambda x:x[8]!=q[8])
  left=round(q[15],5) if q[15]!=None else '–'
  first='–'
  if name in ('march','back','attack','idle','repeat'):
   z=-1 if name=='back' else 1
   for old,x in zip([q]+a,a):
    if old[13] or (x[12]-old[12])*z<=1e-7 and not (name=='attack' and x[11]<old[11]-1e-7):continue
    first=round(1000*(x[1]-t));break
  print('|',name,r['lag'],'|',round(t,3),'|',left,'|',r['accepted'],'|',root,'|',end,'|',first,'|',onset,'|')
  if name in ('march','attack','back'):
   assert all(r['accepted']) and q[13]
   delay.append(end);motion.append(first)
  if name in ('samePrep','ordinaryPrep') or name=='fastPrep' and trial=='longest':
   assert onset==end
   i=1+end//25
   assert r['timeline'][i][15]==r['timeline'][i-1][15]>0
 print('\nMedian / p95 / worst handoff',stats(delay),'ms. Movement along order',stats(motion),'ms.\n')
print('\nLag after the roll is in 25 ms frames. Acceptance is synchronous. Root denotes the first changed authoritative position, independent of prior facing. Movement along order counts progress on z, or toward the left for Attack, after handoff. Next attack records a new primary beat. A dash means no corresponding event or outside the recorded window.')
