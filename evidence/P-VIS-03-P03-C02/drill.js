let mode,orders,events;
const push=pushCombatEvent;
pushCombatEvent=(...args)=>{events.push(JSON.stringify(args));return push(...args)};
window.init=([name,role])=>{
 events=[];orders=[];mode=name;boot(mode==='ridge');chooseRole(role);unit=liveRole(role);
 if(mode==='march'||mode==='crowd')state.enemies=[];
 if(mode==='crowd'){
  const friend=liveRole('lancer');
  friend.x=unit.x+1;friend.z=unit.z;
 }
 if(mode==='flank'||mode==='close'){
  const e=state.enemies[0];e.x=unit.x;e.z=unit.z+(mode==='close'?1:3);
  if(mode==='flank')unit.attack=2.4;
 }
 if(mode==="march")unit.x=4;
 tick(0);
};
window.advance=(i,dt)=>{
 const move=(x,z)=>orders.push([i,x,z,miniatureOrder({type:'move',x,z})]);
 if(mode==='march'){
  if(i===0)move(4,12);
  if(i===44)move(12,7);
  if(i===95)move(1,7);
  if(i===130)orders.push([i,miniatureOrder({type:'hold'})]);
  if(i===146||i===158)move(3,7);
  if(i===240)move(3,3);
 }
 if(mode==='flank'&&i===14){const e=state.enemies[1];e.x=unit.x+2;e.z=unit.z;}
 if(mode==='ridge'&&!i)move(4,11);
 tick(dt);
 const g=individualVisuals.get(unit.id);
 return [state.time,unit.x,unit.z,unit.heading,...Array.from(g.members.values(),m=>{
  const p=miniatureHistory.get(unit.id*8+m.slot);
  return [p.x+MAP_CENTER.x,p.z+(H-1)/2,p.yaw,m.guardTarget?.id,m.bow?.pending,m.bow?.pull,p.ground,blocked(Math.round(p.gx),Math.round(p.gz)),m.home.x,m.home.z]
 })];
};
window.drill=async ([name,role,clock])=>{
 init([name,role]);let rows=[],auth=[];
 for(let i=0;i<(name==='march'?410:185);i++)for(const [j,ms] of clock[i%clock.length].entries()){
  rows.push(advance(j?-1:i,ms/1000));
  auth.push(JSON.stringify([state,paths,orders,events.splice(0),seed,net.slot]));
 }
 return [Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(auth.join())))),orders,rows];
};
