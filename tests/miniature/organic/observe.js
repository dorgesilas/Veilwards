function dummy(x,z){
 $('trainingFaction').value='enemy';$('trainingEnemyType').value='wisp';
 trainingPlacementArmed=true;
 try{if(!trainingSpawnAt(x,z))throw Error('placement');}
 finally{trainingPlacementArmed=false;$('trainingFaction').value='ally'}
}
function vulnerable(on){
 $('trainingInvincible').checked=!on;$('trainingInvincible').onchange();
}
const logHits=[],realHit=resolveCombatEnemyHit;
resolveCombatEnemyHit=(a,e,n)=>{
 const hp=e.hp,d=realHit(a,e,n);
 logHits.push([a.id,a.actorId,e.id,a.kind,hp,e.hp,d,n]);return d;
};
const sample=trace;
let last=new Map();
trace=cmd=>{
 const s=liveRole(chosenRole),cue=occupationAttacks.get(s.id)?.main;
 const r=sample(cmd),g=individualVisuals.get(s.id);
 if(!r.t)last.clear();
 r.observed=cue?[cue.at,cue.target.id,cue.kind,cue.interval]:null;
 r.hit=logHits.splice(0);
 r.target=g.target?.id??null;
 r.eligible=state.enemies.filter(e=>e.hp>0&&dist(s,e)<=s.range+.001).map(e=>e.id);
 r.sim=[...state.squads.map(u=>[u.id,u.x,u.z,u.heading,u.bodyHeading,u.turnProgress,u.turnDuration,u.turnTo,u.route,u.moveVelocity,u.tacticalOrder,u.hitCount,u.mainActionCount,u.attack,u.attackPulse,u.ordinaryScheduledInterval,u.hp,u.soldiers,u.alive,u.retired,u.navOccupancyMult]),
  state.enemies.map(e=>[e.id,e.x,e.z,e.hp,e.invulnerable,e.retired])];
 r.peer=Array.from(individualVisuals.get(1-s.id).members.keys(),i=>{
  const p=miniatureHistory.get((1-s.id)*8+i);return [p.x+MAP_CENTER.x,p.z+(H-1)/2];
 });
 for(const m of r.members){
  const a=g.members.get(m.id),prev=last.get(m.id);
  m.delay=a.playDelay;m.armed=a.playCue?.at;m.active=a.started;m.destination=a.contact||a.started?m.goal:m.home;
  m.finish=a.finishAt;m.facing=a.contact?.id;m.turnAt=a.turnAt;
  m.phaseSpeed=prev&&prev.t<r.t?Math.hypot(prev.x-m.root[12],prev.z-m.root[14])/(r.t-prev.t):0;
  m.ground=blocked(Math.round(m.root[12]),Math.round(m.root[14]));
  last.set(m.id,{x:m.root[12],z:m.root[14],t:r.t});
 }
 return r;
};
