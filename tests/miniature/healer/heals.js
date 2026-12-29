// Matched hero fixture for C02 (no Healer mesh submission) and candidate.
const candidate=typeof miraBand==='function';
const events=[],push=pushCombatEvent;
pushCombatEvent=(...a)=>{events.push([state.time,...a]);return push(...a)};
function setup(){
 seed=51;paths=0;chosenRole='healer';
 if(candidate)resetMiniatures();
 else{
  boot();state.enemies=[];liveRole('archer').x=8;liveRole('archer').z=3;
  trainingPlacementArmed=true;$('trainingFaction').value='ally';$('trainingUnit').value='hero:healer';
  if(!trainingSpawnAt(8,5))throw Error('reference spawn');
  trainingPlacementArmed=false;
  clearViewerControls();reconcileViewerControls();clearNavSpatialGrid();invalidateNavigationCache();
  resetTrainingCombatTest();chooseRole('healer');
 }
 unit=liveRole('healer');resetGeneralUpgrades(0);
 // Same random stream from the first common state after setup.
 seed=51;paths=0;events.length=0;
}
function hit(n,amount='25'){
 const u=state.squads[n];
 if(!selectTrainingDamageTarget('ally',u.id)||!applyTrainingDamage(amount))throw Error('wound');
 chooseRole('healer');
}
function frame(dt){
 if(dt)miniatureStep(dt);
 if(!candidate)return;
 tick(0);drawMiraLines(state.time,1);ink.length=0;
}
setup();frame(0); // warm the inherited lazy Three banner material cache
for(const clock of [[20],[40],[9,31,27,13,16,24,33,7]])for(const mode of
 ['idle','basic','mend','rank1','rank2','mend2','self','captain','movingAlly','busy','switch','casualty','revive']){
 setup();frame(0);
 const s=unit;
 if(['rank1','rank2','mend2'].includes(mode)){
  for(let j=0;j<Number(mode.at(-1));j++)gainGeneralUpgrade(0,'mira-additional-healing');
  hit(1);hit(2);
 }
 if(mode==='self'||mode==='captain')hit(3,mode==='captain'?'75':'25');
 else if(mode!=='idle')hit(0,mode==='busy'?'75':'25');
 if(mode==='mend'||mode==='mend2')skill(s.id);
 if(mode==='movingAlly'){chooseRole('vanguard');marchTo(7);chooseRole('healer')}
 const trace=[],facing=[],lines=[],starts=[],keys=new Set();
 let gap=0,first=true;
 for(let ms=0,i=0;ms<5600;i++){
  if(ms===160&&mode==='busy')skill(s.id);
  if(ms===200&&mode==='casualty')hit(3,'75');
  if(ms===200&&mode==='revive')enterArmyDBNO(s);
  if(ms===200&&mode==='revive')completeArmyRecovery(s,true);
  if(ms===1600&&mode==='switch')hit(1,'50');
  const d=clock[i%clock.length];ms+=d;frame(d/1000);
  trace.push([state.time,seed,paths,selected,net.slot,state.combatLedger.nextId,
   state.squads.map(a=>[a.id,a.x,a.z,a.heading,a.hp,a.maxHp,a.soldiers,a.owner,a.lifecycle,a.heal,a.attack,a.cooldown,a.ordinaryBusyRemaining,a.activeSkillBusyRemaining,a.route,a.tacticalOrder]),
   state.strikes.map(f=>({...f})),state.effects.map(f=>({...f})),state.skillAreas.map(f=>({...f}))]);
  if(!candidate)continue;
  if(miraBody.count!==1||acolytes.count!==s.soldiers||palms.count!==2*(1+s.soldiers))throw Error('body count');
  const g=individualVisuals.get(s.id),figs=[...g.members.values(),g.captain];
  if(!g.banner||g.slots.length!==s.soldiers||g.members.has(4))throw Error('identity');
  if(ms%200===0)facing.push([ms,...figs.map(m=>+m.heading.toFixed(4))]);
  for(const m of figs)if(m.cue&&!keys.has(m.cue.action+'-'+m.slot)){
   keys.add(m.cue.action+'-'+m.slot);starts.push([m.cue.action,m.slot,m.cue.start,state.time]);
  }
  for(const f of activeLines)if(f.at===state.time){
   const index=figs.findIndex(m=>m.slot===f.slot);
   const v=new THREE.Vector3(),a=new THREE.Matrix4();
   palms.getMatrixAt(index*2+1,a);v.setFromMatrixPosition(a);
   gap=Math.max(gap,Math.hypot(f.x-v.x,f.y-v.y,f.z-v.z));
   lines.push([f.action,f.slot,f.index,f.at,f.x,f.y,f.z,f.tx,f.ty,f.tz]);
  }
  if(first||ms%120===0){
   first=false;
   const before=JSON.stringify(miraStats);frame(0);frame(0);
   if(JSON.stringify(miraStats)!==before)throw Error('redraw');
  }
 }
 const heals=events.filter(a=>a[1].event==='heal');
 const primary=heals.filter(a=>['healer-basic','focused-mend'].includes(a[1].source)&&a[1].amount>0);
 if(candidate){
  if(miraStats.cues!==primary.length||miraStats.rises!==miraStats.falls||miraStats.drops||
     lines.length!==new Set(lines.map(a=>a.slice(0,3).join())).size||gap>1e-6)throw Error('pairs '+mode);
  if(['basic','mend','rank1','rank2','mend2','movingAlly','busy','switch'].includes(mode)&&
    (miraStats.gestures!==primary.length*5||lines.length!==primary.length*15))throw Error('membership '+mode);
 }
 fs.writeFileSync('dist/'+process.argv[2]+'-'+mode+clock[0]+'.json',JSON.stringify([events,trace]));
 if(candidate)fs.appendFileSync('dist/heals.jsonl',JSON.stringify({mode,clock:clock[0],heals,stats:miraStats,starts,lines,gap,facing})+'\n');
 console.log(mode,clock[0],heals.length,primary.length,candidate&&[miraStats.gestures,miraStats.rises,miraStats.cancelled]);
}
