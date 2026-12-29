// Run inside the pinned healer host. Record actual rejected poses, not inferred
// collisions from the attack state. Probe a single peer only during diagnostics.
(()=>{
 const tag=process.argv[2], film=process.env.FILM, raster=film&&softwareView();
 const fixed=process.env.FIXED, mixed=live=>live.archetype==='regiment';
 const file=name=>fs.openSync('dist/'+tag+'-'+name,'w');
 const auth=file('sim'),trace=file('trace'),video=film&&file('guard.rgb');
 const put=(fd,o)=>fs.writeSync(fd,JSON.stringify(o)+'\n');
 const blade=protectBlade,room=bladeRoom,shaft=shaftAtPose;
 const blocks=new Map();
 let current,peers;
 protectBlade=(s,m,...args)=>{
  current=m;peers=[...individualVisuals.get(s.id).members.values()].filter(n=>n!==m);
  blade(s,m,...args);current=null;
 };
 bladeRoom=(x,z,u,v,r)=>{
  const ok=room(x,z,u,v,r);
  if(!ok&&current){
   const peer=peers.find(n=>{
    const h=currentPose().bladePeers.get(n.slot);
    return h&&Math.abs(Math.hypot(x+h.dx,z+h.dz)-Math.hypot(miniKey[0],.049+
      (miniKey[2]-.049)*Math.asin(Math.hypot(u,v))/miniKey[3]))<1e-6;
   });
   if(!blocks.has(current))blocks.set(current,[peer?.slot,x,z,u,v,r]);
  }
  return ok;
 };
 function currentPose(){return miniatureHistory.get(unit.id*8+current.slot)}
 shaftAtPose=(s,m,p,d,v,y)=>{
  const ok=shaft(s,m,p,d,v,y);
  if(!ok&&!blocks.has(m)){
   const g=individualVisuals.get(s.id),all=g.members;
   try{
    for(const n of all.values())if(n!==m){
     g.members=new Map([[n.slot,n]]);
     if(!shaft(s,m,p,d,v,y)){blocks.set(m,[n.slot,d,v,y??p.yaw,.158]);break}
    }
   }finally{g.members=all}
  }
  return ok;
 };
 for(const role of Object.keys(lanes))for(const clock of [[40],[20],[9,31,27,13,16,24,33,7]]){
  boot();enterRole(role);unit=liveRole(role);
  const s=unit,heal=role==='healer',spear=role==='lancer',melee=spear||role==='vanguard';
  const a=heal?liveRole('vanguard'):state.enemies[0];
  state.enemies=heal?[]:[a];miniatureOrder({type:'hold'});tick(0);
  Object.assign(a,{x:s.x+(spear?-.5:0),z:s.z+1});clearNavSpatialGrid();
  if(heal)woundRole('vanguard','50');
  const slot=mixed(s)?2:0, poses=[],rejects=new Set();
  let count=0;
  for(let i=0,ms=0;ms<6800;i++){
   if(i===Math.ceil(4500/(clock[0]===40?40:20)))marchTo(2);
   if(i===Math.ceil(5600/(clock[0]===40?40:20)))miniatureOrder({type:'hold'});
   const dt=clock[i%clock.length];ms+=dt;blocks.clear();tick(dt/1000);
   const g=individualVisuals.get(s.id),view=g.arrival||g;
   put(auth,[role,dt,seed,paths,selected,net.slot,state.time,state.squads,state.enemies,state.strikes,state.effects,
    state.pendingSecondaryArrows,combatLedger().events,activeLines.map(f=>[f.at,f.slot,f.tx,f.tz]),bowFlights.map(f=>[f.at,f.tx,f.tz])]);
   for(const m of view.members.values()){
    const p=miniatureHistory.get(8*s.id+m.slot),block=blocks.get(m);
    const pose=p.bladeOpen??p.shaftDraw??p.open;
    if(clock[0]===40&&melee&&m.slot===slot&&i>=77&&i<100){
     poses.push(pose);if(block)rejects.add(block[0]);
    }
    if(clock[0]===40&&melee&&m.slot===slot&&film&&i>=50&&i<150){
     Object.assign(cameraRig,{x:p.x,z:p.z+.08,span:1.22,yaw:-1.1});resize();
     fs.writeSync(video,raster().rgb);
    }
    const matrix=new THREE.Matrix4();
    if(melee)miniKits[role].weapon.getMatrixAt(m.slot,matrix);
    put(trace,[role,clock[0],ms,dt,m.slot,s.x,s.z,p.gx,p.gz,p.x,p.z,p.yaw,m.goalX,m.goalZ,g.target?.id,
     m.guardTarget?.id,m.engagement?.id,m.choice,m.response?.at,m.responseStart,m.readyLock?.id,m.preparedBlocked,
     p.preparedTo,p.swing,pose,p.slide,block,m.localMoving,m.bow?.pending,m.cue?.start,melee?matrix.elements:null]);
    count++;
   }
  }
  if(poses.length){
   const changes=poses.slice(1).filter((v,i)=>Math.abs(v-poses[i])>1e-8).length;
   console.log(JSON.stringify({tag,role,slot,changes,rejects:[...rejects],poses}));
   if(fixed?changes!==0:changes===0)throw Error('guard stability');
  }
  if(!count)throw Error('empty drill');
 }
})();
