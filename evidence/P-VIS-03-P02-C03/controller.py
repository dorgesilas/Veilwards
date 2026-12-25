"""CPU only. Reproduce the size and heading schedule of the existing ANIM-01 workload."""
import sys,json
sys.path.insert(0,'tests/miniature/organic')
from run import old,current,OUT,lab,sync_playwright
code="""
function measure(){
 const base=state.squads[0];
 state.squads=Array.from({length:40},(_,i)=>({...base,id:i,groupId:i,x:2+(i%8)*2,z:2+Math.floor(i/8)*2}));
 state.enemies=Array.from({length:100},(_,i)=>({id:i+100,hp:100,x:1+(i%16),z:1+Math.floor(i/16)}));
 const rounds=[];
 for(let rep=-1;rep<3;rep++){
  clearIndividualVisuals();
  const begin=performance.now();
  for(let frame=0;frame<600;frame++){
   const t=frame/60;
   for(const u of state.squads){
    u.moveVelocity=frame%180<60?1:0;
    u.heading=frame%180<30?Math.PI:0;
    u.route.length=frame%180<60?1:0;
   }
   prepareIndividualVisuals(t);
  }
  if(rep>=0)rounds.push(performance.now()-begin);
 }
 return [rounds,individualVisuals.size,Array.from(individualVisuals.values()).reduce((n,g)=>n+g.members.size,0),
  Array.from(individualVisuals.values()).filter(g=>g.organic).length];
}
"""
with sync_playwright() as pw:
    lab.browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for build,html in [('before',old),('after',current())]:
        page,js=lab.open_page(html,(640,360),script=code)
        rounds,groups,stations,organic=js('measure()')
        assert (groups,stations,organic)==(40,200,40 if build=='after' else 0)
        print(build,rounds,'ms for 600 frames each',sum(rounds)/1800,'ms/frame',groups,stations,organic,flush=True)
        page.close()
    assert not lab.errors,lab.errors
    lab.browser.close()
