// Harness-only setup and telemetry. Commands use the actual Solo handler.
const stats05={},grid05=navSpatialUpdateEntity,resolve05=navResolvePhysicalStep,point05=navPointHostileBlocker;
navSpatialUpdateEntity=(...a)=>{stats05.grid++;return grid05(...a)};
navPointHostileBlocker=(...a)=>{stats05.checks++;return point05(...a)};
navResolvePhysicalStep=(...a)=>{
 const r=resolve05(...a);
 stats05.steps++;
 if(r.blocked)stats05.blocked++;
 if(r.slid)stats05.slides++;
 return r;
};
function scenario(name,clock){
 rng=51;chosenRole='vanguard';resetMiniatures();
 state.trainingEnemyAttacks=false;vulnerable(false);
 const [s,b]=state.squads;
 const issue=(u,a)=>{if(!applyAction(u.id,a,0))throw Error(name+' rejected '+JSON.stringify(a))};
 const go=(u,x,z,extra={})=>issue(u,{type:'move',x,z,...extra});
 const team={marchGroupId:5,marchDirX:0,marchDirZ:1};
 const events={},rows=[],estimate=[];
 const add=(type,x,z)=>{
  if(!recruit(0,'regiment',type,{position:{x,z}}))throw Error('roster');
  clearNavSpatialGrid();
 };
 if(name==='mixed'||name==='crowd'){
  add('knight',8,4);
  if(name==='crowd'){
   add('vanguard',7,3);add('lancer',9,3);
   dummy(8,7);dummy(10,7);
   events[145]=()=>{vulnerable(true)};
  }
  for(const [i,u] of state.squads.entries())go(u,7+i%4,11-Math.floor(i/4),team);
 }else if(name==='attackMove'){
  vulnerable(true);dummy(7,8);
  for(const u of [s,b])issue(u,{type:'tactical',mode:name,x:u.x,z:11,...team});
 }else if(name==='defend'){
  issue(s,{type:'tactical',mode:name,x:7,z:6});
  events[60]=()=>{vulnerable(true);dummy(7,9)};
 }else if(name==='queue'){
  go(s,7,8);go(s,4,8,{queue:true});go(s,4,4,{queue:true});
 }else if(name==='block'){
  dummy(7,8);go(s,7,8);events[125]=()=>go(s,4,10);
 }else if(name==='duel'){
  b.retired=true;clearNavSpatialGrid();state.trainingEnemyAttacks=true;
  dummy(7,9);go(s,7,8);
  events[51]=()=>go(s,7,2);events[140]=()=>go(s,7,8);events[192]=()=>go(s,7,2);
 }else if(name==='manual'){
  vulnerable(true);dummy(4,8);attackDummy(state.enemies[0]);
 }else if(name==='cost'){
  go(s,4,11);
 }else if(name==='passage'){
  go(s,11,5,team);go(b,6,5,team);
 }else throw Error(name);
 for(const u of state.squads)estimate.push(navEstimateRouteTime(u,u.route,'ally',navFootprintRadius(u),navAlliedPenalty(u),marchMaxSpeed(u),marchProfile(u)));
 resetNavTelemetry();Object.assign(stats05,{grid:0,checks:0,steps:0,blocked:0,slides:0});
 let f=0;
 for(let k=0;k<400;k++){
  events[k]?.();
  for(let j=0;j<(clock[0]===40?1:2);j++){
   const dt=clock[f++%clock.length]/1000;
   const start=performance.now();miniatureStep(dt);const cpu=performance.now()-start;
   const units=state.squads.map(u=>[u.x,u.z,u.moveVelocity,u.heading,u.route.length,u.tacticalOrder?.stage,
    u.navOccupancyMult,u.navHostileBlocked,!!u._navRowLeader,u.marchGroup?.id,u.hp,u.hitCount,u.orderQueue?.length,u.type,u.tacticalOrder?.engagementTargetId,u.range]);
   rows.push([state.time,units,state.enemies.map(e=>[e.x,e.z,e.hp,e.id,e.attack,e.moveVelocity]),logHits.splice(0),cpu]);
   if(units.some(u=>blocked(Math.round(u[0]),Math.round(u[1]))))throw Error('terrain '+name);
  }
 }
 return {estimate,stats:{...stats05,repaths:navTelemetry.controlledRepaths,queries:navTelemetry.occupancyQueries},rows};
}
function exclusions(clock){
 resetMiniatures();rng=51;
 const rows=[];
 for(const [archetype,type] of [['hero','vanguard'],['lone','vanguard'],['regiment','archer'],['regiment','knight']]){
  const u={...state.squads[0],archetype,type,route:[{x:7,z:6},{x:6,z:6},{x:6,z:5}]};
  for(let i=0;i<220;i++){
   stepSquadMovement(u,clock[i%clock.length]/1000);
   rows.push([u.x,u.z,u.heading,u.turnProgress,u.moveVelocity]);
  }
 }
 dummy(5,6);const e=state.enemies[0];e.route=[{x:5,z:7},{x:4,z:7}];
 for(let i=0;i<220;i++){
  stepMarchRoute(e,clock[i%clock.length]/1000,enemyMarchProfile(e),enemyMarchMaxSpeed(e));
  rows.push([e.x,e.z,e.heading,e.turnProgress,e.moveVelocity]);
 }
 if(typeof momentumEligible==='function'){
  for(const mode of ['guest','host','solo']){
   net.mode=mode;
   for(const training of [false,true])for(const campaign of [false,true]){
    state.training=training;state.campaign=campaign;
    if(!!momentumEligible(state.squads[0])!==(training&&!campaign&&mode==='solo'))throw Error('guard');
   }
  }
  state.training=true;state.campaign=false;
 }
 return rows;
}
