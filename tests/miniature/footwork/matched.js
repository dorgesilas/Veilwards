// Run under the unchanged Three host. All overrides live in the test process.
(()=>{
 const tag=process.argv[2],mode=process.env.MODE||'on',mixed=tag.startsWith('mixed');
 const file=k=>fs.openSync('dist/'+tag+mode+'-'+k,'w'),auth=file('authority'),body=file('visual');
 const put=(fd,v)=>fs.writeSync(fd,JSON.stringify(v)+'\n');
 const submit=submitMiniature,launch=launchStreak;
 const frames=[],cues=[],log=[],released=[];
 let s,A,B,name,clock,step,orders,record=false,pass;
 if(mode==='off')combatFootwork=()=>{};
 if(mode==='on'){
  const choose=chooseFoot,walk=walkCombatAnchor,update=combatFootwork;
  combatFootwork=(u,g,t,dt,...args)=>{
   const previous=[...g.members.values()].map(m=>[m,m.foot?.pending]);
   update(u,g,t,dt,...args);
   for(const [m,q] of previous){
    if(!q||m.foot.pending||q.closed||!m.foot.fired)continue;
    const recipient=m.bow?q.live:q.target;
    if(!guardObservable(recipient)||m.choice==='order'||m.choice==='invalid')continue;
    log.push([m.slot,m.foot.sequence,'completed',q.at,recipient.id,!!m.captain,q.variant]);
   }
  };
  chooseFoot=(u,g,m,f,e,c)=>{
   const result=choose(u,g,m,f,e,c);
   log.push([m.slot,f.sequence,result,result==='miss'?null:f.direction,result==='miss'?null:f.length,f.x,f.z,e.id]);
   return result;
  };
  walkCombatAnchor=(u,g,m,f,dt,dx,dz,prep,...rest)=>{
   const active=f.active;
   walk(u,g,m,f,dt,dx,dz,prep,...rest);
   if(active&&!f.active)log.push([m.slot,f.sequence,prep?'plant':Math.hypot(f.tx-u.x-f.x,f.tz-u.z-f.z)<.00002?'finish':'blocked',f.x,f.z]);
  };
 }
 launchStreak=(p,b,...a)=>{released.push([p.id,b.shot.at,b.shot.id]);launch(p,b,...a)};
 const mat=mesh=>{const q=new THREE.Matrix4();mesh.getMatrixAt(mesh.count-1,q);return q.elements};
 submitMiniature=(u,i,m,...args)=>{
  submit(u,i,m,...args);
  if(u!==s||!record)return;
  const p=miniatureHistory.get(s.id*8+i),b=m.bow,beat=m.captain&&!b?captainBeats.get(s):null;
  const q=b?.shot||beat||m.response||m.strokeCue;
  const f=m.foot,kit=miniKits[s.type],pose=mat(m.captain?captainBodies[s.type]:kit.body);
  const w=mat(b?bowWood:kit.weapon),world=Math.atan2(pose[8],pose[10]);
  const x=pose[12]+MAP_CENTER.x,z=pose[14]+(H-1)/2;
  const e=b?q:q?.target;
  cues.push([i,args[3],m.readyLock?.id,m.choice,m.heading,m.responseDelay,m.responseStart,m.response?.at,q?.at,e?.id,
   p.swing,beat?.variant,p.load,p.extend,b?.pending,b?.pull,b?.checked,p.faceReason,p.faceId,m.off.x,m.off.z]);
  frames.push([i,x,z,p.yaw,world,Math.atan2(w[4],w[6]),p.faceReason,p.faceId,e&&Math.atan2(e.x-x,e.z-z),m.guardTarget?.id,
   p.gait,p.ground,f?.active||false,f?.placed||false,f?.sequence,f?.fast||false,m.cueAngle||0,
   w[4],w[5],w[6],p.t,m.gesture.swing,m.readyLock?.id]);
 };
 for(const role of ['vanguard','lancer','archer'])for(name of ['pair','mirror','retarget','crowd','sparse','edge','ridge','loss','rush','fast']){
  for(const steps of (['pair','edge','fast'].includes(name)?[[50],[25],[9,31,27,13,16,24,33,7]]:[[40]])){
   clock=steps[0];boot();if(name==='ridge'){state.trainingCustomObstacles=true;invalidateNavigationCache()}enterRole(role);s=unit=liveRole(role);[A,B]=state.enemies;
   state.squads=[s];state.enemies=['sparse','edge'].includes(name)?[A]:[A,B];
   const sign=name==='mirror'?-1:1,dx=name==='edge'?0:.72;
   Object.assign(A,{x:s.x-sign*dx,z:s.z+(name==='edge'?(role==='archer'?3.19:s.range-.01):role==='archer'?2:.62)});
   Object.assign(B,{x:s.x+sign*(name==='crowd'?.28:.76),z:A.z+(name==='crowd'?.11:0)});
   if(name==='sparse'){selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75')}
   if(name==='crowd')action(s.id,{type:'formation',key:'shield'});
   if(name==='fast')setTrainingAttackSpeed(s,2);
   clearNavSpatialGrid();orders=[miniatureOrder({type:'hold'})];
   let next=0;
   for(step=0;state.time<(name==='pair'?8.1:name==='fast'?4.4:3.15);step++){
    if(name==='retarget'&&state.time>=next*1.82){
     const e=next++%2?B:A;orders.push(miniatureOrder({type:'attack',targetId:e.id,...enemyGroundTile(e)}));
    }
    if(name==='loss'&&step===20){state.enemies=[];clearNavSpatialGrid()}
    if(name==='rush'&&[19,20,22,30].includes(step))orders.push(step===30?miniatureOrder({type:'hold'}):marchTo(step===20?11:2));
    if(name==='edge'&&role==='archer'&&step===35)A.z=s.z+3.21;
    if(name==='ridge'&&step===23)orders.push(marchTo(11));
    const dt=steps[step%steps.length]/1000;
    log.length=cues.length=frames.length=released.length=0;
    record=true;tick(dt);record=false;
    const data=[role,name,clock,step,state.time];
    put(auth,[...data,seed,paths,orders,state.squads,state.enemies,state.strikes,state.effects,combatLedger().events,cues,released]);
    put(body,[...data,frames,log]);
    if(step%13===4){
     log.length=0;tick(0);if(log.length)throw Error('redraw');
    }
   }
  }
 }
})();
