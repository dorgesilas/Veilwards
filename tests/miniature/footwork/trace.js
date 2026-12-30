// Before/after station to submission, including zero-time samples.
(()=>{
 const old=submitMiniature;
 let s;
 submitMiniature=(u,i,m,x,z,t,ready)=>{
  old(u,i,m,x,z,t,ready);
  if(u!==s||i<3)return;
  const p=miniatureHistory.get(u.id*8+i),b=m.bow,q=b?.shot||(m.captain?captainBeats.get(u):m.response||m.strokeCue);
  const r={type:s.type,i,t,off:m.off,anchor:m.anchored?[m.anchorX,m.anchorZ]:null,root:[s.x,s.z],gx:x,gz:z,
   target:individualVisuals.get(u.id).target?.id,ready,choice:m.choice,cue:q?.at,active:m.responseStart,phase:p.faceReason,heading:m.heading,yaw:p.yaw,
   pose:[p.swing,p.load,p.extend,b?.pending,b?.pull],travel:[p.gait,p.ground,p.x+MAP_CENTER.x,p.z+(H-1)/2],speed:m.profile.step,
   moving:m.localMoving,nav:navSpatial.built,range:s.range};
  console.log(JSON.stringify(r))
 };
 for(const role of ['vanguard','lancer','archer']){
  boot();enterRole(role);s=unit=liveRole(role);const [a,b]=state.enemies;
  state.squads=[s];state.enemies=[a,b];Object.assign(a,{x:s.x-.72,z:s.z+(role==='archer'?2:.62)});Object.assign(b,{x:s.x+.76,z:a.z});
  clearNavSpatialGrid();miniatureOrder({type:'hold'});for(let j=0;j<160;j++)tick(.04);
 }
})();
