// Same seeded actors and controller. Compare the whole squad records,
// all ledger entries, world FX, ownership and the release timetable.
(()=>{
const tag=process.argv[2],out=fs.openSync('dist/'+tag+'-authority.ndjson','w');
const ok=(v,msg)=>{if(!v)throw Error(msg)};
let frames=0,peak=0,maxShift=0,prior=new Map(),seam=0,armed=0,quiet=0;
const put=x=>fs.writeSync(out,JSON.stringify(x)+'\n');
function frame(dt){
 tick(dt);drawMiraLines(state.time,1);
 const t=state.time;frames++;
 for(const b of miniBatches)ok(b.count<=b.instanceMatrix.count,'capacity');
 peak=Math.max(peak,miniShadow.count);
 const actors=state.squads.filter(s=>s.alive&&!s.retired);
 ok(miniShadow.count===actors.reduce((a,s)=>a+1+s.soldiers,0),'count');
 for(const s of actors){
  const p=miniatureHistory.get(8*s.id+4),last=prior.get(s);
  ok(p&&Number.isFinite(p.x+p.yaw+p.ground),'history');
  if(last)maxShift=Math.max(maxShift,Math.hypot(p.x-last.x,p.z-last.z));
  prior.set(s,{x:p.x,z:p.z});
  if(s.type==='healer'){
   const m=individualVisuals.get(s.id).captain;
   if(m.cue)armed++;else if(!m.localMoving&&!p.gait){quiet++;ok(!p.rise,'awareness dip')}
   const a=new THREE.Matrix4();staffBatch.getMatrixAt(0,a);
   const palm=new THREE.Vector3().setFromMatrixPosition(a);
   for(const f of activeLines)if(f.slot===4&&f.at===t)
    seam=Math.max(seam,palm.distanceTo(new THREE.Vector3(f.x,f.y,f.z)));
  }
 }
 put([seed,paths,selected,t,net.slot,state.squads,state.enemies,state.strikes,state.effects,state.pendingSecondaryArrows,
  combatLedger().events,activeLines.map(f=>[f.action,f.slot,f.index,f.at,f.tx,f.tz,f.falling]),
  bowFlights.map(f=>[f.at,f.tx,f.tz]),miraStats]);
}
for(const ridge of [false,true]){
 boot(ridge);frame(0);
 for(const s of state.squads)ok(s.archetype==='hero'&&s.soldiers===4&&s.regimentHalf==null&&!momentumEligible(s)&&supportMarch(s)===(s.type==='healer'),'identity');
 for(const n of [0,3,2,1,0]){controls[n].click();if(n!==3)marchTo(11)}
 for(let i=0;i<220;i++){
  if([20,82,120].includes(i))for(const n of [0,3,2,1,0]){controls[n].click();controls[26].click()}
  if(i===25){enterRole('healer');controls[24].click();controls[20].click();controls[23].click()}
  if(i===42||i===150)for(const r of Object.keys(lanes)){enterRole(r);miniatureOrder({type:'hold'})}
  if(i===52||i===160)for(const r of Object.keys(lanes)){enterRole(r);marchTo(i===52?2:10)}
  frame(.04);
 }
}
// Special actions, explicit secondary attacks, upgrade triggers and
// genuine fifth-action piercing. Harness compresses only the base interval.
boot();
for(const id of ['kael-coordinated-attack','wren-piercing-strike','mira-additional-healing'])changeTrainingUpgrade(id,1);
for(const [i,s] of state.squads.entries()){
 enterRole(s.type);miniatureOrder({type:'hold'});
 if(i===3)continue;
 Object.assign(state.enemies[i],{x:s.x,z:s.z+1});
 s.attackSpeedBonus=3;
}
clearNavSpatialGrid();frame(0);
const stats={},events=pushCombatEvent;
pushCombatEvent=(r,...rest)=>{
 const k=r.source+' '+r.event;stats[k]=(stats[k]||0)+1;return events(r,...rest);
};
let shots=0,melee=0;
const observe=observePrimary;
observePrimary=(s,e,a,t)=>{
 const old=captainBeats.get(s),accepted=observe(s,e,a,t);
 if(!a)ok(!accepted&&old===captainBeats.get(s),'unowned cue');
 if(accepted){if(s.type==='archer')shots++;else melee++}
 return accepted;
};
for(let i=0;i<205;i++){
 if(i===4){enterRole('healer');controls[20].click();controls[23].click()}
 if(i===30)for(const s of state.squads.slice(0,3))skill(s.id);
 if(i===64){
  for(const s of state.squads.slice(0,3))coordinateSingleAttack(s,state.enemies[0],null,liveRole('lancer'));
 }
 if(i===90){enterRole('healer');controls[22].click();controls[21].click()}
 if(i===110)for(const s of state.squads.slice(0,3)){selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75')}
 if(i===140)for(const s of state.squads)recoverAllyHP(s,s.maxHp);
 frame(.04);
}
console.log(JSON.stringify({tag,frames,peak,armed,quiet,seam,shots,melee,stats,maxShift,miraStats}));
ok(stats['wren-piercing-strike trigger']&&stats['kael-coordinated-attack attack']&&armed&&quiet&&seam<1e-6,'special');
fs.closeSync(out);
})();
