"""Preserve every non-presentation field and inspect actual submitted matrices."""
from observe import *
sys.path.insert(0,'tests/miniature/prep')
from check import view, sweep
from math import dist,hypot
from collections import Counter

def measure(key,a,b,counters,swept):
 assert len(a)==len(b)
 metrics=Counter()
 spear=key.startswith('lancer')
 prev=False
 for i,(r,q) in enumerate(zip(a,b)):
  assert r.keys()==q.keys()
  for k in r:
   if k!='members':assert r[k]==q[k],(key,i,k)
  assert len(r['members'])==len(q['members'])
  changed=False
  for j,(m,n) in enumerate(zip(r['members'],q['members'])):
   assert m.keys()==n.keys()
   for k in m:
    if k not in ('root','boots','weapon','phaseSpeed','visible','pose'):
     assert m[k]==n[k],(key,i,j,k)
   assert m['visible'][:4]+m['visible'][5:]==n['visible'][:4]+n['visible'][5:]
   if m==n:continue
   protected=m.get('facing')!=None or m.get('armed')!=None or m.get('active') or m['committed'] or m['visible'][5] or m['rank'] or 'pivot' in m or r['target']!=None
   if protected:
    for k in ['root','weapon','boots','visible']:assert m[k]==n[k],(key,i,j,k)
   assert not n['ground']
   pos=view.pos(n)
   delta=dist(view.pos(m),pos)
   assert delta<=.05601,(key,i,j,delta)
   assert dist(pos,q['root'][:2])<=1.35001
   assert abs(m['root'][13]-n['root'][13])<.00901
   if m['root']!=n['root'] or m['boots']!=n['boots']:changed=True
   metrics['offset']=max(metrics['offset'],delta)
   if i:
    step=dist(pos,view.pos(b[i-1]['members'][j]))
    metrics['maxChangedStep']=max(metrics['maxChangedStep'],step)
    assert step<=.16
  if i and (changed or prev) and len(b[i-1]['members'])==len(q['members']):
   if any(x['root']!=y['root'] for x,y in zip(b[i-1]['members'],q['members'])):
    sweep(b[i-1]['members'],q['members'],spear,swept)
    swept['intervals']+=1
  prev=changed
  metrics['frames']+=1;metrics['changed']+=int(changed)
 counters.update(frames=len(a),changed=metrics['changed'])
 return metrics

def arrival(rows):
 j=max(i for i,r in enumerate(rows) if r['root'][5])+1
 at=rows[j]['t'];idx=range(j,len(rows))
 def offsets(r):return [[u-v for u,v in zip(view.pos(m),r['root'][:2])] for m in r['members']]
 def last(k):
  return round(max(rows[i]['t']-at for i in idx if dist(view.pos(rows[i]['members'][k]),view.pos(rows[i-1]['members'][k]))>1e-6),4)
 end=rows[-1];o=offsets(end)
 return dict(frame=j,at=round(at,5),snap=dist(rows[j-1]['root'][:2],rows[j]['root'][:2]),
  rest=next(round(r['t']-at,4) for r in rows[j:] if r['rest']),last=[last(k) for k in range(5)],
  finalError=[dist(p,m['home']) for p,m in zip(o,end['members'])],
  centroid=hypot(*(sum(c)/5 for c in zip(*o))),
  outside=sum(rows[i]['t']-rows[i-1]['t'] for i in idx if any(hypot(*x)>1.35 for x in offsets(rows[i]))),
  peak=max(dist(view.pos(m),view.pos(n)) for i in idx if i>j for m,n in zip(rows[i]['members'],rows[i-1]['members'])),
  remaps=sum(len(r['remaps']) for r in rows[j:]))
def compare(clock):
 folder=Path('dist/sealed')/clock
 limits=dict.fromkeys(['own','allied','blade','spear','lowered'],10)|dict.fromkeys(['leash','step','baseStep','poleY'],0)
 counts=Counter();summary=Counter();swept=Counter(peer=10,weapon=10,boot=10)
 results={}
 for path in sorted(folder.glob('*C.gz')):
  key=path.name[:-4]
  a,b=[json.load(gzip.open(folder/(key+c+'.gz'))) for c in 'BC']
  m=results[key]=measure(key,a,b,summary,swept)
  print(clock,key,m,flush=True)
  if key.split('-')[1] in ('rest45','straight','reverse','rest180','march45','long','rest90'):
   m['arrival']=[arrival(r) for r in [a,b]]
   assert m['arrival'][1]['outside']==0 and m['arrival'][1]['remaps']==1
   if key.endswith('long'):
    assert min(m['arrival'][1]['finalError'])>.01
    assert all(r['members']==b[-1]['members'] for r in b[-600:])
  if key in stock:
   for r in b:
    for member in r['members']:member['heading']=member['visible'][2]
   m['inspector']=view.inspect(b,key,1 if clock=='40' else 2,counts,limits,True)
 print(clock,summary,swept,counts,limits)
 assert limits['own']>=.19 and limits['leash']<=1.35 and min(limits['blade'],limits['spear'])>.07 and limits['lowered']>.15
 assert limits['step']<=.16 and limits['baseStep']<=.10001 and limits['poleY']<=.08001
 assert swept['peer']>.19 and swept['weapon']>.07 and swept['boot']>.05
 assert set(cases)<=results.keys()
 (dst/(clock+'.json')).write_text(json.dumps(dict(summary=summary,swept=swept,counts=counts,limits=limits,cases=results),indent=1))
if __name__=='__main__':
 for clock in sys.argv[1:] or clocks:compare(clock)
