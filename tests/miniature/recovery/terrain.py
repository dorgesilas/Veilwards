"""Ridge and constrained-passage foot-center probes."""
from observe import *
script=seed+replay.script('40')+extra+probe+"""
const baselineTrace=trace;
trace=c=>{
 const r=baselineTrace(c);
 for(const m of r.members){
  m.feet=m.boots.map(([x,y,z])=>[terrain(x,z),y-.057-terrain(x,z),blocked(Math.round(x),Math.round(z))]);
 }
 return r;
};
"""
with browser():
 pages=[lab.open_page(source(n),(640,480),script=script) for n in [6,7]]
 for role in ('vanguard','lancer'):
  for name in ('ridge','choke'):
   key=role+'-'+name
   pair=[]
   for tag,(_,js) in zip('BC',pages):
    raw=base64.b64decode(js('rng=51;pack(runSteps('+json.dumps(cases[key])+'))'))
    (dst/(key+tag+'.gz')).write_bytes(raw)
    rows=json.loads(gzip.decompress(raw))
    pair.append(rows)
    feet=[foot for r in rows for m in r['members'] for foot in m['feet']]
    print(key,tag,len(feet),sorted(set(h for h,_,_ in feet)),min(y for _,y,_ in feet),max(y for _,y,_ in feet),sum(block for *_,block in feet),flush=True)
   for a,b in zip(*pair):
    assert a['auth']==b['auth']
    for u,v in zip(a['members'],b['members']):
     if u['root']!=v['root']:
      assert all(x[0]==y[0] and not y[2] and y[1]>=.00399 for x,y in zip(u['feet'],v['feet']))
 for p,_ in pages:p.close()
