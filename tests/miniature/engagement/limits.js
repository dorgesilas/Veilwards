const check6=(v,msg)=>{if(!v)throw Error(msg)};
for(const role of ['archer','healer']){
 const heal=role==='healer';
 for(const delta of [-.00001,0,.00001]){
  boot();enterRole(role);unit=liveRole(role);
  const s=unit,a=heal?liveRole('vanguard'):state.enemies[0],limit=heal?3:s.range+.001;
  // Subtract from 5 so the edge is exactly representable after subtraction.
  a.x=s.x;a.z=s.z-limit-delta;clearNavSpatialGrid();
  miniatureOrder({type:'hold'});if(heal)woundRole('vanguard');
  const prior=nextFlight;
  for(let i=0;i<60;i++)tick(.04);
  const real=heal?miraStats.cues:bowOrders.has(s);
  const legal=dist(s,a)<=limit;
  console.log(role,'actual boundary',dist(s,a),limit,legal,real);
  check6(!!real===legal&&!!stationTarget(s,a,occupationNeighborGrid,true)===legal,'limit');
 }
 boot();enterRole(role);unit=liveRole(role);
 const s=unit,a=heal?liveRole('vanguard'):state.enemies[0],b=heal?liveRole('lancer'):state.enemies[1];
 a.x=s.x;a.z=s.z+s.range+.1;b.x=s.x+2;b.z=s.z;
 if(heal){a.hp--;b.hp--}
 const cells=occupationNeighborGrid();
 check6(!stationTarget(s,a,()=>cells)&&stationTarget(s,b,()=>cells)===b,'cross-target');
 const member={};setEngagement(member,b);member.post=true;
 setEngagement(member,null);check6(!member.post,'invalidate');
 a.z=s.z+2;
 for(const change of [{retired:true},{alive:false},{hp:0}]){
  const old={...a};Object.assign(a,change);
  check6(!stationTarget(s,a,occupationNeighborGrid,true),'invalid');
  Object.assign(a,old);
 }
 check6(!stationTarget(s,{...a},occupationNeighborGrid,true),'lost identity');
 if(heal){
  check6(!stationTarget(s,s,occupationNeighborGrid,true),'self pursuit');
  a.hp=a.maxHp;a.attackPulse=1;
  check6(!stationTarget(s,a,occupationNeighborGrid),'healthy');
 }
 boot();enterRole(role);unit=liveRole(role);
 const u=unit,t=heal?liveRole('vanguard'):state.enemies[0];
 t.x=u.x;t.z=u.z+u.range-.01;clearNavSpatialGrid();miniatureOrder({type:'hold'});
 if(heal)woundRole('vanguard','75');
 tick(0);const g=individualVisuals.get(u.id),figs=[...g.members.values(),...(heal?[g.captain]:[])];
 let step=0,spread=0;
 for(let i=0;i<420;i++){
  if(i===125){t.z=u.z+u.range+.1;clearNavSpatialGrid()}
  const old=figs.map(m=>[m.off.x,m.off.z]);
  tick(.04);drawMiraLines(state.time,1);
  if(i===124)spread=Math.max(...figs.map(m=>m.off.z-m.home.z));
  if(i>=125)figs.forEach((m,j)=>{
   check6(!m.post&&!m.engagement,'exit claim');
   step=Math.max(step,Math.hypot(m.off.x-old[j][0],m.off.z-old[j][1]));
  });
 }
 const error=Math.max(...figs.map(m=>Math.hypot(m.off.x-m.home.x,m.off.z-m.home.z)));
 console.log(role,'advance, exit max step, remaining',spread,step,error);
 check6(spread>.5&&step<.1&&error<.11,'cohesion');
 t.z=u.z+u.range-.01;clearNavSpatialGrid();
 for(let i=0;i<6;i++)tick(.04);
 check6(figs.some(m=>m.post),'reenter');
 miniatureOrder({type:'move',x:u.x,z:3});tick(.04);
 check6(figs.every(m=>!m.post),'new move');
}
// Exercise the composed callers with two simultaneous targets. Give the
// observer the outside identity and leave both objects in the actual grid.
for(const role of ['archer','healer']){
 boot();enterRole(role);unit=liveRole(role);
 const s=unit,heal=role==='healer',a=heal?liveRole('vanguard'):state.enemies[0],b=heal?liveRole('lancer'):state.enemies[1];
 a.x=b.x=s.x;a.z=s.z+s.range+.08;b.z=s.z+s.range-.02;
 if(heal){a.hp--;b.hp--}
 clearNavSpatialGrid();tick(0);
 const g=individualVisuals.get(s.id),members=[...g.members.values(),...(heal?[g.captain]:[])];
 const observe=x=>{for(const m of members){
  if(heal){m.watch=x;m.watchAt=Infinity}else{m.guardTarget=x;m.guardNext=Infinity}
 }};
 const redraw6=()=>{state.time+=.04;tick(0)};
 observe(a);redraw6();
 check6(members.every(m=>!m.post&&!m.engagement),'other target leaked');
 observe(b);redraw6();
 check6(members.some(m=>m.post&&m.engagement===b),'no legal replacement');
 b.retired=true;redraw6();
 check6(members.every(m=>!m.post&&!m.engagement),'retired claim');
 if(heal){
  a.hp=a.maxHp;a.attackPulse=1;observe(a);redraw6();
  a.z=s.z+2.99;redraw6();
  check6(members.every(m=>!m.post&&!m.engagement)&&members.some(m=>m.ready>0),'healthy readiness');
  woundRole('vanguard');tick(.04);
  check6(members.some(m=>m.engagement===a),'wound');
 }
 console.log(role,'simultaneous targets, switch, invalidation passed');
 boot();enterRole(role);unit=liveRole(role);
 const root=unit,target=heal?liveRole('vanguard'):state.enemies[0];
 target.x=root.x;target.z=root.z+1.9;clearNavSpatialGrid();
 miniatureOrder({type:'hold'});if(heal)woundRole('vanguard');
 const count=nextFlight;
 for(let i=0;i<30;i++){
  if(i===5){target.z=root.z+root.range+.2;clearNavSpatialGrid()}
  tick(.04);drawMiraLines(state.time,1);
  const group=individualVisuals.get(root.id);
  if(i>=5)for(const m of [...group.members.values(),...(heal?[group.captain]:[])])
   check6(!m.post&&!m.engagement,'mid-gesture exit');
 }
 const n=heal?miraStats.falls:nextFlight-count;
 console.log(role,'committed effects after live target moved at .20',n);
 check6(n===(heal?15:5),'committed snapshot');
}
