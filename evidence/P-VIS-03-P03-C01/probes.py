from lab import *
with sync_playwright() as pw:
 p=page(launch(pw))
 def run(x):return p.evaluate("run","(()=>{"+x+"})()")
 print('fatal',run("""
 boot();const e=state.enemies[0];e.invulnerable=false;e.hp=1;e.x=4;e.z=7;
 attackDummy(e);for(let i=0;i<25;i++)tick(.04);
 if(e.hp>0||bowFlights.length!==5)throw Error('fatal');
 return [e.hp,bowFlights.length,bowOrders.get(unit)];"""))
 print('awareness',run("""
 boot();unit.attack=60;
 const a=state.enemies[0],e=state.enemies[1];a.x=4;a.z=8;
 const result=[];
 for(let i=0;i<180;i++){
  if(i===15){e.x=5.2;e.z=5.2}
  if(i===60){e.x=4.01;e.z=8}
  if(i>=60)e.x=4+.01*Math.sin(i);
  if(i===140)marchTo(2);
  tick(.04);
  if(i%10===0)result.push([i,...Array.from(individualVisuals.get(unit.id).members.values(),m=>m.guardTarget?.id)]);
 }
 if(bowFlights.length)throw Error('guard fired');
 return result;"""))
 print('reset',run("""boot();tick(.04);return [bowFlights.length,miniKits.archer.body.count,!!bowOrders.get(unit)]"""))
 print('arrival',run("""marchTo(2);let last,d=0;
 for(let i=0;i<350;i++){tick(.04);const pos=Array.from(individualVisuals.get(unit.id).members.values(),m=>[m.off.x,m.off.z]).flat();
 if(i>300)d=Math.max(d,...pos.map((n,k)=>Math.abs(n-last[k])));last=pos}
 return [unit.x,unit.z,unit.route.length,d]"""))
