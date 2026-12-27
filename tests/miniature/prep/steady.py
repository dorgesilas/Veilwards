"""Isolate hot pose arithmetic from reset, caches, camera and other renderer work."""
from capture import *
script=seed+base.script()+"""
function isolate(){
 rng=51;chosenRole='vanguard';resetMiniatures();marchTo(11);
 for(let i=0;i<38;i++){miniatureStep(.04);trace('')}
 marchTo(2);
 for(let i=0;i<5;i++){miniatureStep(.04);trace('')}
 const s=liveRole(chosenRole),g=individualVisuals.get(s.id),m=g.members.get(0),p=miniatureHistory.get(s.id*8);
 if(!p.pivoting||!p.plantWeight)throw Error('missing');
 const x=p.x,z=p.z,t=state.time;
 return count=>{
  for(let i=0;i<count;i++){
   p.x=x;p.z=z;p.stride=.005;
   observePlant(s,g,t,.04,0,0,false);
   turningStep(s,m,p,t,.04);
  }
  return [p.yaw,p.x,p.z];
 };
}
const runHot=isolate();
"""
with browser():
    p,js=lab.open_page(B,(320,240),script=script)
    c=p.context.new_cdp_session(p)
    for _ in range(5):js('runHot(30000)')
    c.send('HeapProfiler.startSampling',dict(samplingInterval=256,includeObjectsCollectedByMajorGC=True,includeObjectsCollectedByMinorGC=True))
    print(js('runHot(20000)'))
    profile=c.send('HeapProfiler.stopSampling')['profile']
    def walk(n):
        yield n['callFrame']['functionName'],n['selfSize']
        for child in n['children']:yield from walk(child)
    print([(name,v) for name,v in walk(profile['head']) if v or name in ['turningStep','observePlant','pivotRoom']][:40])
    (out/'hot.json.gz').write_bytes(gzip.compress(json.dumps(profile).encode(),mtime=0))
    p.close()
