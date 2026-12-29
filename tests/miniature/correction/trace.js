// Only the harness moves threats. Ordinary Training chooses all actions.
(()=>{
 const tag=process.argv[2],fd=fs.openSync('dist/'+tag+'-focus','w');
 let watch,clock,mode,ms,dt,frames,zoom;
 const submit=submitMiniature;
 const record=(m,name)=>{if(frames)(frames[m.slot]??=[]).push([name,m.heading])};
 const fluid=fluidStep,guard=guardMember,response=playResponse,primary=typeof facePrimary==="function"&&facePrimary;
 fluidStep=(s,g,m,...a)=>{fluid(s,g,m,...a);if(s===watch)record(m,'fluid')};
 guardMember=(s,m,...a)=>{guard(s,m,...a);if(s===watch)record(m,'scan')};
 playResponse=(s,g,m,...a)=>{response(s,g,m,...a);if(s===watch)record(m,'response')};
 if(primary)facePrimary=(s,m,...a)=>{primary(s,m,...a);if(s===watch)record(m,'primary')};
 submitMiniature=(s,i,m,x,z,t,r)=>{
  submit(s,i,m,x,z,t,r);
  if(s!==watch||!frames)return;
  const p=miniatureHistory.get(s.id*8+i),b=m.bow;
  const q=m.cue||b?.shot||(m.captain?captainBeats.get(s):m.response||m.strokeCue);
  const e=q?.target||q?.live;
  const active=m.cue||b&&(b.pending||b.pull)||m.captain&&(p.load||p.extend)||m.response||m.gesture.swing;
  record(m,b?'bow':m.support?'support':'occupation');
  const row={snapshot:[q?.x,q?.z],timeLeft:m.responseEnd,order:s.tacticalOrder?.type,turnEnded:q?.turnEnded,clock,mode,zoom,ms,t,dt,role:s.type,id:s.id,i,root:[s.x,s.z],station:[x,z,m.anchorX,m.anchorZ],
   at:q?.at??q?.start,action:q?.action??q?.id,target:e?.id,destination:[e?.x,e?.z],scan:m.guardTarget?.id??m.patient?.id,
   closed:q?.closed,active:!!active,writers:frames[i],yaw:p.yaw,priorAim:p.aim,focus:p.faceId,aim:p.faceAim,reason:p.faceReason,
   pose:[p.angle,p.load,p.extend,p.guard,p.swing,b?.pending,b?.pull,m.raise],choice:m.choice,lock:!!m.response,
   ledger:i===4?combatLedger().events.slice(-3):undefined};
  fs.writeSync(fd,JSON.stringify(row)+'\n');
 };
 for(const role of Object.keys(lanes))for(const c of [[40],[20],[9,31,27,13,16,24,33,7]])for(mode of ["cross","loss","order","reverse"]){
  clock=c[0];watch=null;boot();enterRole(role);unit=liveRole(role);
  const s=unit,heal=role==='healer',e=heal?liveRole('vanguard'):state.enemies[0],f=state.enemies[1];
  state.squads=heal?[s,e]:[s];state.enemies=heal?[]:[e,f];
  Object.assign(e,{x:s.x-.71,z:s.z+.7});Object.assign(f,{x:s.x+.84,z:s.z+.82});
  clearNavSpatialGrid();miniatureOrder({type:'hold'});if(heal)woundRole('vanguard','50');
  watch=s;zoom=mode==='cross'?4:17;cameraRig.span=zoom;resize();
  for(let k=0,end=mode==='cross'?3000:1250,total=0;total<end;k++){
   ms=total;dt=c[k%c.length];total+=dt;
   if(mode==="reverse"&&ms>=120){e.x=s.x+.84;e.z=s.z-.5;clearNavSpatialGrid()}
   if(mode==='cross'){
    const a=Math.cos(ms*.009);e.x=s.x-.71*a;f.x=s.x+.84*a;
    e.z=s.z+.87-.17*a;f.z=s.z+.85+.17*a;clearNavSpatialGrid();
   }
   if(mode==='loss'&&ms<240&&total>=240){if(heal)e.alive=false;else state.enemies=[f];clearNavSpatialGrid()}
   if(mode==='order'){
    if(ms<200&&total>=200)marchTo(2);
    if(ms<520&&total>=520)miniatureOrder({type:'hold'});
    if(ms<820&&total>=820&&!heal)miniatureOrder({type:'attack',targetId:f.id});
   }
   frames=[];tick(dt/1000);frames=null;
  }
 }
})();
