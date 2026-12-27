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
 for tag,src in [('B',B),('squared',B.replace('function observePlant(s,g,t,dt,dx,dz,changed){\n const leg=s.route?.[0],distance=Math.hypot(dx,dz);','function observePlant(s,g,t,dt,dx,dz,changed){\n const leg=s.route?.[0],distance=Math.sqrt(dx*dx+dz*dz);').replace('Math.hypot(leg.x-s.x,leg.z-s.z)>.025','(leg.x-s.x)**2+(leg.z-s.z)**2>.025**2'))]:
    p,js=lab.open_page(src,(320,240),script=script)
    c=p.context.new_cdp_session(p)
    for _ in range(5):js('runHot(30000)')
    for n in (0,2000,10000,20000,10000):
        c.send('HeapProfiler.collectGarbage')
        usage=lambda:c.send('Runtime.getHeapUsage')['usedSize']
        start=usage()
        js('runHot('+str(n)+')')
        print(tag,n,usage()-start,flush=True)
    p.close()
