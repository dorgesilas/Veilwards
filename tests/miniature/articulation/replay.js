// Run in the existing offline host. All cues come from ordinary Training attacks.
// Optional film is a separate pass because softwareView invokes render().
(()=>{
 const tag=process.argv[2],film=!!process.env.FILM,mixed=tag.startsWith('mixed');
 const out=name=>fs.openSync('dist/'+tag+'-'+name,'w');
 const log=film?null:out('recovery'),sim=film?null:out('authority10');
 const video=film&&out('film.rgb'),raster=film&&softwareView();
 const put=(fd,row)=>fs.writeSync(fd,JSON.stringify(row)+'\n');
 const metrics={tag,frames:0,motion:0,redraw:0,attacks:0,rebound:0,shaft:0,folds:0,opens:0};
 const matrix=(batch,index)=>{
  const a=new THREE.Matrix4();batch.getMatrixAt(index,a);return a;
 };
 const array=a=>a.elements.map(x=>+x.toFixed(7));
 const former=submitMiniature,sequence=sequenceOccupation,blade=swordPose,shaft=settleShaft;
 let watch,rows,dt,previous,contacts;
 sequenceOccupation=(s,m,...args)=>{sequence(s,m,...args);m.testInput=m.gesture.swing};
 swordPose=(p,r)=>{blade(p,r);p.testRaw=miniKey[3]};
 settleShaft=(s,m,p,t,safe)=>{
  shaft(s,m,p,t,safe);p.testSafe=safe;
  p.testFull=shaftAtPose(s,m,p,1,-spearRetraction);
 };
 // Identify the actual first peer that rejects a candidate using the original
 // predicate on a one-peer view, restoring the group before continuing.
 function probe(name,fn,s,m,args){
  const result=fn(...args);
  if(!result&&s===watch&&!contacts.has(m)){
   const g=individualVisuals.get(s.id),all=g.members;
   try{
    for(const n of all.values())if(n!==m){
     g.members=new Map([[n.slot,n]]);
     if(!fn(...args)){contacts.set(m,[name,n.slot]);break}
    }
   }finally{g.members=all}
  }
  return result;
 }
 const prep=preparedShaftOpen,at=shaftAtPose;
 preparedShaftOpen=(s,m,p)=>probe('preview',prep,s,m,[s,m,p]);
 shaftAtPose=(s,m,p,...rest)=>probe('shaft',at,s,m,[s,m,p,...rest]);
 const originalRoom=bladeRoom,protect=protectBlade;
 let subject,peer;
 protectBlade=(s,m,p,d)=>{
  subject=m;peer=null;
  const g=individualVisuals.get(s.id);
  // The blade loop visits each member in order, including swept samples.
  const history=p.bladePeers??=new Map(),get=history.get;
  history.get=function(slot){peer=slot;return get.call(this,slot)};
  try{protect(s,m,p,d)}finally{history.get=get;subject=null}
 };
 bladeRoom=(...a)=>{
  const ok=originalRoom(...a);
  if(!ok&&subject&&!contacts.has(subject))contacts.set(subject,['blade',peer,a[4]]);
  return ok;
 };
 submitMiniature=(s,i,m,...rest)=>{
  former(s,i,m,...rest);
  if(film||s!==watch)return;
  const p=miniatureHistory.get(s.id*8+i),hero=!!(m.captain||m.support&&i===4)&&(!mixed||m.support);
  const g=individualVisuals.get(s.id),kit=miniKits[s.type],bow=!!m.bow;
  const beat=typeof captainBeats==='undefined'?null:captainBeats.get(s);
  const cue=m.response||m.strokeCue,attack=hero?beat:cue;
  const base=miniRoot.clone(),inv=base.clone().invert();
  const batch=m.support?(i===4?staffBatch:rodBatch):bow?bowWood:kit.weapon;
  const weapon=matrix(batch,batch.count-1),local=inv.clone().multiply(weapon);
  const arm=[-4,-3,-2,-1].map(k=>matrix(miniSleeves,miniSleeves.count+k));
  const grips=[1,3].map(k=>new THREE.Vector3(0,1,0).applyMatrix4(arm[k]).applyMatrix4(inv).toArray());
  const pitch=Math.acos(clamp(local.elements[5],-1,1));
  const last=previous.get(m),open=p.open??p.shaftDraw??p.bladeOpen;
  if(dt&&last){
   if(open<last.open-.05)metrics.folds++;
   if(open>last.open+.05)metrics.opens++;
   if(Math.hypot(p.gx-last.station[0],p.gz-last.station[1])>.0001)metrics.motion++;
  }
  const row={i,root:[s.x,s.z,s.heading],station:[p.gx,p.gz,m.anchorX,m.anchorZ],display:[p.x,p.ground,p.z,p.yaw],
   writer:m.support?'equipMira':bow?hero?'equipLongbow':'equipBow':hero?'equipCommander':s.type==='lancer'?'settleShaft':'swordPose/protectBlade',
   id:beat?.id,variant:beat?.variant,closed:beat?.closed,cue:attack?.at,delay:m.responseDelay,end:hero&&beat?beat.at+.44:m.responseEnd,
   phase:m.support?m.cue?.start:bow?m.bow.pull:hero?[p.load,p.extend,p.stance,p.readyDraw]:[!!m.response,!!m.responseStart,m.choice],
   target:g.target?.id,ready:m.readyLock?.id,blocked:m.preparedBlocked,preview:p.testSafe,full:p.testFull,
   reject:contacts.get(m),guard:p.guard,request:p.requestDraw,open,slide:p.slide,crowded:p.crowdedUntil,
   input:m.testInput,swing:p.swing,wind:p.wind,raw:p.testRaw,pitch,grips,base:array(base),weapon:array(weapon),local:array(local),arms:arm.map(array)};
  if(hero&&p.lane)row.peers=[...p.lane].map(([id,h])=>[id,h.x,h.z,h.u,h.v]);
  if(last&&!dt){
   const diff=Math.max(...row.local.map((x,k)=>Math.abs(x-last.local[k])),...row.arms.flat().map((x,k)=>Math.abs(x-last.arms.flat()[k])));
   metrics.redraw=Math.max(metrics.redraw,diff);
  }
  rows.push(row);previous.set(m,row);
 };
 for(const role of Object.keys(lanes)){
  const sword=role==='vanguard',spear=role==='lancer',heal=role==='healer',melee=sword||spear;
  for(const mode of melee?['rank','open','shield','spear','lost','march','hold']:['rank','march']){
   if(film&&(!melee||mode!=='rank'))continue;
   for(const clock of film?[[40]]:[[40],[20],[9,31,27,13,16,24,33,7]]){
    watch=null;boot();enterRole(role);unit=liveRole(role);const s=unit,e=heal?liveRole('vanguard'):state.enemies[0];
    state.squads=heal?[s,e]:[s];state.enemies=heal?[]:[e];
    const dx=mode==='rank'?(sword?(mixed?.25:-.5):mixed?-.8:0):0;
    Object.assign(e,{x:s.x+dx,z:s.z+(melee?1:heal?1:2)});clearNavSpatialGrid();
    if(['shield','spear'].includes(mode))action(s.id,{type:'formation',key:mode});
    miniatureOrder({type:'hold'});
    if(mode==='open'&&!mixed){selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75')}
    if(heal)woundRole('vanguard','50');
    watch=s;previous=new Map();contacts=new Map();rows=[];dt=0;tick(0);
    const slot=sword?(mixed?2:0):3;
    let events=0,interrupted=false;
    for(let k=0,ms=0;ms<(film?3200:mode==='rank'?3200:1200);k++){
     if(!interrupted&&ms>=240){
      if(mode==='lost')e.hp=0;
      if(mode==='march')marchTo(2);
      if(mode==='hold')miniatureOrder({type:'hold'});
      interrupted=true;
     }
     rows=[];contacts.clear();dt=clock[k%clock.length];ms+=dt;tick(dt/1000);
     if(film){
      const p=miniatureHistory.get(s.id*8+slot);
      Object.assign(cameraRig,{x:p.x,z:p.z+.26,span:1.02,yaw:-1.12});resize();
      fs.writeSync(video,raster().rgb);continue;
     }
     const ledger=combatLedger().events;
     const attacks=ledger.slice(events).filter(x=>x.event==='attack');events=ledger.length;
     metrics.frames++;metrics.attacks+=attacks.length;
     put(sim,[role,mode,clock[0],ms,seed,paths,selected,net.slot,state.squads,state.enemies,state.strikes,state.effects,
      state.pendingSecondaryArrows,ledger,activeLines.map(f=>[f.at,f.slot,f.tx,f.tz]),bowFlights.map(f=>[f.at,f.tx,f.tz])]);
     const focus=rows.find(r=>r.i===slot);
     if(mode==='rank'&&melee&&focus){
      if(sword&&focus.wind>.5&&focus.swing>0&&ms>450&&ms<600&&focus.raw<.6)metrics.rebound++;
      if(spear&&mixed&&ms>=2520&&ms<=2720&&focus.full&&focus.guard<.95)metrics.shaft++;
     }
     if(mode==='rank'||clock[0]===40)put(log,{role,mode,clock:clock[0],ms,dt,attacks,strikes:state.strikes.map(e=>[e.kind,e.life]),rows});
     if(k%7===2){rows=[];dt=0;tick(0)}
    }
   }
  }
 }
 console.log(JSON.stringify(metrics));
})();
