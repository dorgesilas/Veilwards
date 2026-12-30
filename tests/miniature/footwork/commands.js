// Choose one long lateral candidate in the harness. No changes to cadence,
// readiness, movement rates or the controller in command tests.
(()=>{
 const mode=process.env.MODE||'on',tag=process.argv[2],fd=fs.openSync('dist/'+tag+mode+'-orders','w');
 let key=0,goal=0;
 if(mode==='on'){
  footKey=()=>{
   for(key=0;;key++){
    const h=footHash(key^0x9e3779b1);
    if(h/2**32<.4&&Math.floor(footHash(h^9137)/2**32*4)===goal&&footHash(h^7351)/2**32>.92)return key;
   }
  }
 }else if(mode==='off')combatFootwork=()=>{};
 for(const name of ['march','back','attack','repeat','reject','stop','queue','ordinaryPrep','fastPrep','samePrep','block','remove','idle']){
  for(const lag of (['march','back','attack'].includes(name)?[0,3,6]:[0])){
   boot();enterRole('vanguard');const s=unit=liveRole('vanguard'),[a,b]=state.enemies;
   state.squads=[s];state.enemies=[a,b];Object.assign(a,{x:7,z:5.82});Object.assign(b,{x:6,z:5.98});
   clearNavSpatialGrid();selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75');
   miniatureOrder({type:'hold'});
   if(name==='queue')miniatureOrder({type:'attack',targetId:a.id,...enemyGroundTile(a)});
   const accelerated=name.endsWith('Prep');
   if(accelerated)setTrainingAttackSpeed(s,2/.55-1);
   if(name==='idle'){state.enemies=[];clearNavSpatialGrid()}
   let old=null,send=-1,accepted=[],timeline=[],prev=false;
   for(let i=0;i<63;i++){
    const target=accelerated?(name==='samePrep'?22:19):name==='idle'?3:19+lag;
    if(i===target){
     send=state.time;
     if(name==='block'){
      const q=individualVisuals.get(s.id).members.get(4).foot;
      Object.assign(b,{x:mode==='on'?q.tx:7.39,z:mode==='on'?q.tz:5.11});clearNavSpatialGrid()
     }else if(name==='remove'){state.enemies=[b];clearNavSpatialGrid()}
     else if(name==='queue'){

      accepted.push(miniatureOrder({type:'move',x:7,z:11,queue:true}));
     }else if(name==='stop')accepted.push(miniatureOrder({type:'hold'}))
     else if(name==='attack'||name==='fastPrep'||name==='samePrep')accepted.push(miniatureOrder({type:'attack',targetId:accelerated?a.id:b.id,...enemyGroundTile(accelerated?a:b)}))
     else if(name==='reject')accepted.push(miniatureOrder({type:'move',x:-2,z:-1}))
     else if(name!=='ordinaryPrep')accepted.push(marchTo(name==='back'?2:11));
    }
    if(name==='repeat'&&(i===target+1||i===target+2))accepted.push(marchTo(i===target+1?2:11));
    tick(.025);
    const m=individualVisuals.get(s.id).members.get(4),p=miniatureHistory.get(s.id*8+4),f=m.foot;
    const sample=[i,state.time,s.x,s.z,s.route.length,s.tacticalOrder?.targetId,seed,combatLedger().events.length,captainBeats.get(s)?.at,p.load,p.extend];
    if(name!=='block')fs.writeSync(fd,JSON.stringify([name,lag,accepted,...sample,state.squads,state.strikes,state.enemies,combatLedger().events])+'\n');
    if(i>=target-2&&i<target+19)timeline.push([...sample,p.x+MAP_CENTER.x,p.z+(H-1)/2,!!f?.active,!!f?.fast,
     f?.placed?Math.hypot(s.x+f.x-f.tx,s.z+f.z-f.tz):null,p.faceReason,p.faceId,p.yaw,p.gait,s.orderQueue?.length]);
   }
   if(mode==='on')console.log(JSON.stringify({name,key,lag,send,accepted,timeline}));
  }
 }
})();
