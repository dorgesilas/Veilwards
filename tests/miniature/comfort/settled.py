"""Separate quiet-loop heap samples from dispatch, admission, warm-up and reset."""
from profile08 import *
from collections import Counter

code=bench.replace("if(name==='reverse')", """
 window.quiet=count=>{
  for(let i=0;i<count;i++){miniatureStep(.04);tick()}
  return state.squads.map(s=>{
   const g=individualVisuals.get(s.id);
   return [s.x,s.z,s.route.length,g.slots.filter(id=>g.members.get(id).anchored).length];
  });
 };
 if(name==='reverse')""")
report={}
with browser() as br:
    for n in [6,8]:
        p,js=lab.open_page(source(n),(320,240),script=code)
        start=js("job('idle',1,false);quiet(512)")
        session=p.context.new_cdp_session(p)
        runs=report[n]=[]
        for i in range(3):
            session.send('HeapProfiler.startSampling',dict(samplingInterval=512,
                includeObjectsCollectedByMajorGC=True,includeObjectsCollectedByMinorGC=True))
            end=js('quiet(512)')
            assert start==end and all(s[2]==0 for s in end)
            data=session.send('HeapProfiler.stopSampling')['profile']
            sizes=Counter()
            def add(node):
                sizes[node['callFrame']['functionName']]+=node['selfSize']
                for child in node['children']:add(child)
            add(data['head'])
            runs.append(dict(groups=end,total=sum(sizes.values()),functions={k:sizes[k] for k in
               ['keepFormation','walkAnchors','placeAnchor','sampleMiniature','observePlant','turningStep']}))
            print(n,i,runs[-1],flush=True)
        session.detach()
        p.close()
(dst/'settled.json').write_text(json.dumps(report,indent=1)+'\n')
