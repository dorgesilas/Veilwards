// Same shared Training field, real Hold, one-tile Move, Hold and live target exit.
const tag6=process.argv[2],v6=typeof stationTarget==='function',film6=!!process.env.FILM;
const report6=[],authority6=[],gate6=personalRange,oldEvent6=pushCombatEvent;
let trace6,events6;
pushCombatEvent=(...a)=>{events6?.push([state.time,...a]);return oldEvent6(...a)};
personalRange=(s,m,a,p)=>{
 const ok=gate6(s,m,a,p);
 const x=p?p.x+MAP_CENTER.x:s.x+(m.anchored?m.anchorX:m.off.x);
 const z=p?p.z+(H-1)/2:s.z+(m.anchored?m.anchorZ:m.off.z);
 const d=Math.hypot(x-a.x,z-a.z);
 if(ok!==(d<=s.range*.8))throw Error('personal gate');
 if(s===unit)trace6.gates.push([state.time,a.id,a.action??a.at,m.slot,p?'emit':'start',d,.8*s.range,ok]);
 return ok;
};
const capture6=film6?softwareView():null;
for(const clock of film6?[[40]]:[[40],[20],[9,31,27,13,16,24,33,7]])
for(const role of ['archer','healer']){
 events6=[];boot();enterRole(role);unit=liveRole(role);
 const s=unit,heal=role==='healer',a=heal?liveRole('vanguard'):state.enemies[0];
 const limit=heal?3:s.range+.001;
 a.x=s.x;a.z=s.z+s.range+.06;clearNavSpatialGrid();
 miniatureOrder({type:'hold'});if(heal)woundRole('vanguard');
 trace6={role,clock,limit,target:a.id,frames:[],gates:[],outsideClaims:0,advance:0};
 tick(0);const g=individualVisuals.get(s.id),slots=[...g.members.values(),...(heal?[g.captain]:[])];
 const rows=[],first=nextFlight;
 let frameIndex=0,moved=false,held=false,exit=false,reentry=false;
 for(let i=0,ms=0;ms<17200;i++){
  if(!moved&&ms>=5000){moved=true;miniatureOrder({type:'move',x:s.x,z:6})}
  if(!held&&ms>=8400){held=true;miniatureOrder({type:'hold'})}
  if(!exit&&ms>=9600){exit=true;a.z=s.z+s.range+.10;clearNavSpatialGrid();if(heal)woundRole('vanguard')}
  if(!reentry&&ms>=14000){reentry=true;a.z=s.z+s.range-.01;clearNavSpatialGrid()}
  const dt=clock[i%clock.length];ms+=dt;tick(dt/1000);drawMiraLines(state.time,1);
  const d=dist(s,a),poses=slots.map(m=>{
   if(ms<=5000){
    trace6.outsideClaims+=Number(!!m.post);
    trace6.advance=Math.max(trace6.advance,m.off.z-m.home.z);
   }
   if(v6&&m.post&&(!m.engagement||dist(s,m.engagement)>limit))throw Error('invalid claim');
   return [m.slot,m.off.x,m.off.z,!!m.post,m.engagement?.id??null,Math.hypot(m.off.x-m.home.x,m.off.z-m.home.z)];
  });
  if(i%4===0||ms===5000)trace6.frames.push([ms,s.z,a.z,d,d<=limit,a.hp,poses,heal?miraStats.rises:nextFlight-first]);
  rows.push(JSON.stringify([ms,seed,paths,state.time,selected,net.slot,state.combatLedger.nextId,
    state.squads.map(u=>[u.id,u.owner,u.x,u.z,u.moveVelocity,u.heading,u.tacticalOrder,u.route,u.hp,u.soldiers,u.lifecycle,u.cooldown,u.attack,u.heal]),
    state.enemies.map(e=>[e.id,e.hp,e.x,e.z]),state.strikes,state.effects]));
  if(film6&&i%3===2){
   Object.assign(cameraRig,{x:s.x-MAP_CENTER.x,z:7-(H-1)/2,span:16.6,yaw:.1});resize();
   fs.writeFileSync('dist/'+tag6+role+'park'+(frameIndex++)+'.rgb',capture6().rgb);
  }
 }
 if(trace6.gates.some(r=>r[0]<5)||!trace6.gates.some(r=>r[0]>5&&r[0]<9.6&&r[4]==='emit'&&r[7]))throw Error('walk');
 if(v6?trace6.outsideClaims||trace6.advance>.01:!trace6.outsideClaims)throw Error('outside');
 trace6.stats={...miraStats};trace6.events=events6;report6.push(trace6);authority6.push([events6,rows]);
 console.log(role,clock[0],trace6.outsideClaims,trace6.advance,trace6.gates.filter(r=>r[4]==='emit'&&r[7]).length,frameIndex);
}
if(!film6){
 fs.writeFileSync('evidence/P-VIS-03-P03-C06/'+tag6+'-park.json',JSON.stringify(report6));
 fs.writeFileSync('dist/'+tag6+'-auth.json',JSON.stringify(authority6));
}
