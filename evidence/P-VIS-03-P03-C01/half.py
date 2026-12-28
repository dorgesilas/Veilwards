from lab import *
with sync_playwright() as pw:
 p=page(launch(pw))
 for dt in [[.04],[.02],[.009,.031,.027,.013]]:
  for fraction in [.499,.501]:
   result=p.evaluate('run',"""(()=>{
     boot();tick(.04);let e=state.enemies[0];e.x=4;e.z=7;
     attackDummy(e);tick(.04);const m=individualVisuals.get(unit.id).members.get(0),b=m.bow;
     const when=b.start+(b.end-b.start)*FRACTION,steps=STEPS;
     let i=0;while(state.time<when-1e-8)tick(Math.min(steps[i++%steps.length],when-state.time));
     const f=bowProgress(b,state.time);
     if(!marchTo(2))throw Error('move');
     const pending=b.pending;
     for(let k=0;k<10;k++)tick(steps[k%steps.length]);
     return [f,pending,b.quick,b.pull,unit.route.length];
   })()""".replace('FRACTION',str(fraction)).replace('STEPS',str(dt)))
   print(dt,result)
   assert result[1]==result[2]==(fraction>.5)
