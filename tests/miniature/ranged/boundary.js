// Boundary and all-in use the training scheduler. All-out changes only
// displayed stations. Exit advances a fixed snapshot while translating
// the viewer fixture. Obstruction injects an impassable strip locally.
const decisions=[],observations=[],auth=[],tag=process.argv[2],candidate4=typeof personalRange==='function';
let scenario,role4,ring=0;
const impact=bowImpact;
bowImpact=(...args)=>{ring++;return impact(...args)};
if(candidate4){
 const gate=personalRange;
 personalRange=(s,m,a,p)=>{
  const ok=gate(s,m,a,p),x=p?p.x+MAP_CENTER.x:s.x+(m.anchored?m.anchorX:m.off.x),
        z=p?p.z+(H-1)/2:s.z+(m.anchored?m.anchorZ:m.off.z),d=Math.hypot(a.x-x,a.z-z);
  if(ok!==(d<=s.range))throw Error('distance');
  decisions.push([scenario,role4,state.time,a.action??a.at,a.id,m.slot,p?'emit':'start',x,z,d,s.range,ok]);
  return ok;
 };
}
for(role4 of ['archer','healer'])for(scenario of ['boundary','in','out','exit','wall','moving','beyond']){
 const heal=role4==='healer';
 boot();if(heal){enterRole(role4);unit=liveRole(role4)}
 const s=unit,a=heal?liveRole('vanguard'):state.enemies[0];
 const distance=s.range-(scenario==='in'?1:.01);
 a.x=s.x;a.z=s.z+distance;clearNavSpatialGrid();tick(0);
 const group=individualVisuals.get(s.id),figs=[...group.members.values(),...(heal?[group.captain]:[])];
 if(scenario==='out')figs.forEach((m,i)=>{
  m.home.x=m.off.x=(i-2)*.34;m.home.z=m.off.z=-.44;
 });
 const ground=occupationGroundOpen;
 if(scenario==='wall')occupationGroundOpen=(b,x,z,u,v)=>b===s&&v<-.23&&z>-.23?false:ground(b,x,z,u,v);
 if(heal)woundRole('vanguard');else attackDummy(a);
 const base=nextFlight,frames=[],start=decisions.length;
 ring=0;
 for(let i=0;i<115;i++){
  if(scenario==='moving'&&i>6&&i<39)a.x+=.016;
  if(scenario==='beyond'&&i===1)a.z+=1;
  if(scenario==='exit'&&i===5)s.z-=1;
  if(i&&['exit','beyond'].includes(scenario)){state.time+=.04;tick(0)}else tick(.04);
  drawMiraLines(state.time,1);
  if(i===1||i===6)render();
  auth.push([scenario,role4,i,seed,paths,s.x,s.z,s.heading,s.moveVelocity,s.route.length,s.owner,a.hp,
   state.combatLedger.events.length,state.strikes.map(f=>[f.tx,f.tz,f.kind,f.life]),state.effects.length]);
  const pos=figs.map(m=>{
   const p=miniatureHistory.get(s.id*8+m.slot),x=p.x+MAP_CENTER.x,z=p.z+(H-1)/2;
   return [m.slot,x,z,Math.hypot(x-a.x,z-a.z)];
  });
  if(i%5===0||i===114)frames.push([i,pos,nextFlight-base,miraStats.rises,miraStats.falls,ring,state.effects.length]);
 }
 occupationGroundOpen=ground;
 const stats={...miraStats},calls=decisions.slice(start),emits=calls.filter(r=>r[6]==='emit'&&r.at(-1)).length;
 const releases=heal?stats.rises:nextFlight-base;
 if(candidate4&&(emits!==releases||stats.drops||stats.bowDrops||stats.falls!==stats.rises||
  scenario==='out'&&frames[3][heal?3:2]!==0))throw Error('accounting '+role4+scenario);
 observations.push({scenario,role4,frames,stats,releases});
 console.log(role4,scenario,releases,stats.bowRange,stats.lineRange,frames[3].slice(2),ring);
}
fs.writeFileSync('dist/'+tag+'-boundary.json',JSON.stringify(auth));
fs.writeFileSync('evidence/P-VIS-03-P03-C04/'+tag+'.json',JSON.stringify({decisions,observations}));
