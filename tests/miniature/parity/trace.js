// Test-only view of the original occupation, submission and attachment paths.
function testDamage(role,amount){selectTrainingDamageTarget("ally",liveRole(role).id);if(!applyTrainingDamage(amount))throw Error("damage")}
const mini=typeof submitMiniature==='function',flags={},roots=[],weapons=[],remaps=[];
const originalBanner=drawIndependentBanner,assign=assignCoordinatedStations;
drawIndependentBanner=(s,x,y,z,...args)=>{
 flags[s.id]=[x+MAP_CENTER.x,y,z+(H-1)/2];
 return originalBanner(s,x,y,z,...args);
};
assignCoordinatedStations=(g,c,s)=>{
 assign(g,c,s);
 remaps.push([c,s,...Array.from(g.members.values(),m=>[m.slot,m.stationSlot,m.off.x+(m.displayX||0),m.off.z+(m.displayZ||0),...g.layout.soldiers[m.slot]])]);
};
function read(batch,i){
 const mat=new THREE.Matrix4();batch.getMatrixAt(i,mat);
 mat.elements[12]+=MAP_CENTER.x;mat.elements[14]+=(H-1)/2;
 return mat.elements;
}
if(!mini){
 const put=submitInfantry,figure=drawFigurine;
 submitInfantry=(style,i,...a)=>{
  put(style,i,...a);
  if(i===0)roots.push(read(style.batches[i],style.batches[i].count-1));
 };
 drawFigurine=(...a)=>{
  const p=figure(...a);
  weapons.push([p.x,p.y,p.z,p.swordYaw,p.swordRoll,p.lanceTilt,a[5],a[4]]);
  return p;
 };
}
function trace(cmd){
 const t=state.time;
 roots.length=weapons.length=remaps.length=0;
 beginInfantry();startDraw(true,true);beginBannerFrame();
 if(mini)beginMiniatures();
 prepareIndividualVisuals(t);
 const s=liveRole(chosenRole);
 for(const unit of state.squads)drawSquad(unit,t);
 const group=individualVisuals.get(s.id),b=group.banner,k=mini&&miniKits[s.type];
 const members=group.slots.map((id,i)=>{
  const m=group.members.get(id),cue=m.sequenceCue,offset=s.id?state.squads[0].soldiers:0;
  const p=mini&&miniatureHistory.get(s.id*8+id);
  return {id,slot:m.stationSlot,off:[m.off.x,m.off.z],home:[m.home.x,m.home.z],goal:[m.goalX,m.goalZ],
   moving:m.localMoving,gait:m.gait,phase:m.localPhase,heading:m.heading,swing:m.gesture.swing,
   cue:cue&&[cue.at,cue.interval,cue.opening,cue.target?.id,m.sequenceFraction],depart:m.departAt,
   committed:!!m.finishing,ground:blocked(Math.round(s.x+m.off.x),Math.round(s.z+m.off.z)),root:mini?read(k.body,i):roots[i+offset],weapon:mini?read(k.weapon,i):weapons[i+offset],
   visible:p&&[p.gx,p.gz,p.yaw,p.beat,p.stride,p.ready,p.swing]};
 });
 return JSON.parse(JSON.stringify({t,cmd,root:[s.x,s.z,s.heading,s.turnTo,s.turnProgress,s.route.length,s.moveVelocity,s.hitCount,s.hp,s.attack,s.tacticalOrder?.targetId,s.mainActionCount],
  travel:group.travelling,flag:flags[s.id],goal:[s.x+b.goalX,s.z+b.goalZ],remaps,members}));
}
function runSteps(steps){
 const rows=[];
 for(const [cmd,n] of steps){
  if(cmd)eval(cmd);
  for(let i=0;i<n;i++){
   if(rows.length)miniatureStep(.04);
   const frame=trace(i?'':cmd);
   if(i===0||rows.at(-1)?.travel&&!frame.travel){
    const again=trace('');
    if(JSON.stringify(frame.flag)!==JSON.stringify(again.flag)||frame.members.some((m,k)=>m.phase!==again.members[k].phase||m.visible&&m.visible[3]!==again.members[k].visible[3]))throw Error('duplicate render');
    frame.rechecked=true;
   }
   rows.push(frame);
  }
 }
 return rows;
}
