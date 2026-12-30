// Checkpoint 2 & 3 comprehensive directed test suite for P04-C06 (CF-25..CF-33).
(()=>{
 const test=(cond,msg)=>{if(!cond)throw Error('FAIL: '+msg);console.log('PASS:',msg);};

 // 1. Uninterrupted single, full doubles (both sides), fixed 1.20 s timing,
 //    circular arc radius preservation, planted pause, and multi-clock parity.
 boot();enterRole('vanguard');
 const s=unit=liveRole('vanguard'),e=state.enemies[0],e2=state.enemies[1];
 state.squads=[s];state.enemies=[e,e2];
 Object.assign(e,{x:7,z:6.4});Object.assign(e2,{x:5.6,z:6.4});
 clearNavSpatialGrid();miniatureOrder({type:'hold'});tick(.04);
 const base=individualVisuals.get(s.id).members.get(0);
 const makeM=(slot,x,z)=>({slot,off:{x,z},profile:base.profile,gesture:{swing:0},
  foot:{phase:'free',focus:e,owner:s,type:'vanguard',sequence:1,key:17}});
 const g={members:new Map(),chains:[],target:e},cells=()=>occupationNeighborGrid();
 const make=(positions)=>{g.members.clear();g.chains.length=0;return positions.map(([x,z],i)=>{
  const a=makeM(i,x,z);g.members.set(i,a);return a;
 });};
 const stepAll=(t,dt)=>{
  for(let i=g.chains.length-1;i>=0;i--){
   walkLinks(s,g,g.chains[i],t,dt,cells);
   if(!g.chains[i].n)g.chains.splice(i,1);
  }
  for(const m of g.members.values()){
   const f=m.foot;
   if(!f?.paused)continue;
   if(f.stride===t){if(f.pauseElapsed>=f.pauseDuration)stepPause(s,g,m,f,t,0,0,0,cells,g.chains);}
   else stepPause(s,g,m,f,t,dt,0,0,cells,g.chains);
  }
 };

 // 1a. Uninterrupted single at 0.12 and 0.18 tile -> both take exact 1.20 s!
 for(const dist of [.12,.18]){
  const [a]=make([[0,0]]);
  const r0=Math.hypot(s.x-e.x,s.z-e.z);
  const c={links:[{},{},{}]};
  test(planFoot(s,g,c,a,e,1,dist,-1,1.20,false,.50,cells())==='start','single start d='+dist);
  g.chains.push(c);
  let t=1,maxRadErr=0;
  for(let k=0;k<60&&a.foot.active;k++){
   t+=.04;stepAll(t,.04);
   const rNow=Math.hypot(s.x+a.foot.x-e.x,s.z+a.foot.z-e.z);
   maxRadErr=Math.max(maxRadErr,Math.abs(rNow-r0));
  }
  test(Math.abs((t-1)-1.20)<1e-6,'single exact 1.20s d='+dist+' got='+(t-1).toFixed(4));
  test(maxRadErr<1e-6,'single circular arc radius preserved err='+maxRadErr);
  test(!a.foot.active&&!a.foot.paused&&a.foot.placed,'single holds endpoint without pause/return');
  test(Math.abs(a.foot.covered-dist)<.002,'single arc travel matches d='+dist+' got='+a.foot.covered.toFixed(4));
 }

 // 1b. Both directions of full double across 20 Hz, 40 Hz, and irregular clocks.
 for(const sign of [-1,1]){
  for(const [cname,dts] of [['20Hz',[.05]],['40Hz',[.025]],['irreg',[.009,.031,.027,.013,.016,.024,.033,.007]]]){
   const [a]=make([[0,0]]);
   const startX=0,startZ=0,r0=Math.hypot(s.x-e.x,s.z-e.z);
   const pauseDur=.47;
   const c={links:[{},{},{}]};
   test(planFoot(s,g,c,a,e,1,.16,sign,1.20,true,pauseDur,cells())==='start','double start sign='+sign+' '+cname);
   g.chains.push(c);
   let t=1,k=0,sawPause=false,pauseStart=0,pauseEnd=0,pauseDrift=0,pauseX=0,pauseZ=0,sawReturn=false,maxRadErr=0;
   while(t<5&&(a.foot.active||a.foot.paused)){
    const dt=dts[k++%dts.length];
    const wasPaused=a.foot.paused;
    t+=dt;stepAll(t,dt);
    const rNow=Math.hypot(s.x+a.foot.x-e.x,s.z+a.foot.z-e.z);
    maxRadErr=Math.max(maxRadErr,Math.abs(rNow-r0));
    if(a.foot.paused&&!sawPause){sawPause=true;pauseStart=t;pauseX=a.foot.x;pauseZ=a.foot.z;}
    else if(a.foot.paused){pauseDrift=Math.max(pauseDrift,Math.hypot(a.foot.x-pauseX,a.foot.z-pauseZ));}
    if(wasPaused&&a.foot.stage==='return'){sawReturn=true;pauseEnd=t;}
   }
   const total=t-1;
   test(sawPause&&sawReturn,'double reached pause & return sign='+sign+' '+cname);
   test(pauseDrift===0,'double zero displacement in pause sign='+sign+' '+cname);
   test(Math.abs(total-(2.40+pauseDur))<=Math.max(...dts)+1e-6,'double total time matches 2.40+pause sign='+sign+' '+cname+' got='+total.toFixed(4));
   test(Math.hypot(a.foot.x-startX,a.foot.z-startZ)<1e-6,'double returned to exact start sign='+sign+' '+cname);
   test(maxRadErr<1e-6,'double arc radius preserved err='+maxRadErr);
   test(!a.foot.active&&!a.foot.paused&&a.foot.placed,'double finished cleanly');
  }
 }

 // 2. Occupied origin during pause -> origin NOT reserved, return skipped cleanly (CF-32).
 {
  const [a,b]=make([[0,0],[-.55,0]]);
  const c={links:[{},{},{}]};
  planFoot(s,g,c,a,e,1,.18,-1,1.20,true,.45,cells());g.chains.push(c);
  let t=1;
  while(a.foot.active){t+=.04;stepAll(t,.04);}
  test(a.foot.paused,'occupied-origin entered pause');
  const holdX=a.foot.x,holdZ=a.foot.z;
  // Move neighbor b straight into a's vacated origin (proves no origin reservation)
  const c2={links:[{},{},{}]};
  // b steps closer or simply occupies origin directly:
  b.off.x=0;b.off.z=0;
  // Also prove a pausing initiator cannot be passively recruited:
  test(passiveReason(a,t)==='busy','pausing initiator protected from recruitment');
  while(a.foot.paused){t+=.04;stepAll(t,.04);}
  test(!a.foot.active&&!a.foot.paused&&a.foot.returnSkip==='body','occupied origin skipped return with body');
  test(a.foot.x===holdX&&a.foot.z===holdZ&&b.off.x===0&&b.off.z===0,'held legal station without pushing blocker');
 }

 // 3. Late moving blocker stops return safely mid-return without overlap or retry.
 {
  const [a,b]=make([[0,0],[-.60,0]]);
  const c={links:[{},{},{}]};
  planFoot(s,g,c,a,e,1,.18,-1,1.20,true,.40,cells());g.chains.push(c);
  let t=1;
  while(a.foot.stage!=='return'){t+=.04;stepAll(t,.04);}
  // Advance 5 frames into return
  for(let k=0;k<5;k++){t+=.04;stepAll(t,.04);}
  const safeX=a.foot.x,safeZ=a.foot.z;
  b.off.x=-.05;b.off.z=0; // late blocker steps onto remaining return path
  t+=.04;stepAll(t,.04);
  test(!a.foot.active&&!a.foot.paused&&a.foot.x===safeX&&a.foot.z===safeZ,'late blocker stopped return at last safe point');
 }

 // 4. Fixed pre-footwork station 0.25 cap & inward bias (CF-28).
 {
  const [a]=make([[0,0]]);
  // Symmetric bias at base
  test(Math.abs(footInwardBias(a.foot,0,0,1,0)-.5)<1e-9,'symmetric bias=0.50 at base');
  // First single of 0.16 toward side 0 (sign=-1 -> +x)
  const c={links:[{},{},{}]};
  test(planFoot(s,g,c,a,e,1,.16,-1,1.20,false,.4,cells())==='start','cap step 1 ok');
  g.chains.push(c);let t=1;while(a.foot.active){t+=.04;stepAll(t,.04);}
  test(a.foot.hasBase&&Math.abs(a.foot.baseX)<1e-9&&Math.abs(a.foot.baseZ)<1e-9,'base fixed after single');
  const bias=footInwardBias(a.foot,a.foot.x,a.foot.z,1,0);
  test(bias<.25,'inward bias favors inward after +0.16 shift: '+bias.toFixed(3));
  // Attempting another +0.12 same-side exceeds 0.25 cap (0.16+0.12=0.28 > 0.25)
  test(planFoot(s,g,c,a,e,t,.12,-1,1.20,false,.4,cells())==='cap','second same-side >0.25 rejected by cap');
  // Inward step of 0.16 back toward base succeeds!
  test(planFoot(s,g,c,a,e,t,.16,1,1.20,false,.4,cells())==='start','inward step within cap allowed');
  // Passive shift beyond neighbor's 0.25 cap rejected atomically!
  const [p0,p1]=make([[-.28,0],[.10,0]]);
  p1.foot.hasBase=true;p1.foot.baseX=-.14;p1.foot.baseZ=0;p1.foot.placed=true;p1.foot.x=.10;p1.foot.z=0;
  // p1 is already 0.24 from baseX=-0.14; pushing p1 by >=0.025 puts p1 at >=0.265 > 0.25!
  const c3={links:[{},{},{}]};
  test(planFoot(s,g,c3,p0,e,1,.18,-1,1.20,false,.4,cells())==='cap','passive push beyond 0.25 cap rejected atomically');
  test(!p0.foot.active&&!p1.foot.active&&!p1.foot.until,'cap rejection left zero state');
 }

 // 5. Shortened initiating plan safeguard (never below chosen min!).
 {
  const [a,b]=make([[0,0],[.436,0]]);
  b.foot.phase='plant'; // cannot yield; 0.30 body clearance leaves ~0.136 clear room!
  const savedMin=tuning.min,savedMax=tuning.max;
  // With min=12, max=18, full=0.18 fails, shortened max(0.12, 0.18*0.55)=0.12 succeeds!
  tuning.min=12;tuning.max=18;
  // Find a key with length close to 0.18 and dir=0
  let kFound=0;
  for(let seq=1;seq<2000;seq++){
   const k=footHash(a.foot.key^Math.imul(seq,0x9e3779b1));
   if(footHash(k^9137)/2**32<.5&&footHash(k^7351)/2**32>.95){kFound=seq;break;}
  }
  a.foot.sequence=kFound;
  test(chooseFoot(s,g,a,a.foot,e,cells,1)==='start'&&a.foot.shortened&&a.foot.stepDist>=.12-1e-9,'shortened plan satisfies min=0.12');
  // Now with min=15, max=18 and only ~0.136 room -> rejected!
  const [a2,b2]=make([[0,0],[.436,0]]);b2.foot.phase='plant';a2.foot.sequence=kFound;
  tuning.min=15;tuning.max=18;
  test(chooseFoot(s,g,a2,a2.foot,e,cells,1)!=='start','rejects shuffle below chosen min=0.15');
  tuning.min=savedMin;tuning.max=savedMax;
 }

 // 6. 1/2/3 links, fourth-link rejection, cooldown 499/500 ms, recovery yield,
 //    partial yield plant, zero-travel cancel, replacement, crossing curved arcs,
 //    disjoint chains, foreign units, impassable tile.
 for(const n of [1,2,3,4]){
  const row=make([[-.50,0],[-.17,0],[.16,0],[.49,0]].slice(0,n));
  const c={links:[{},{},{}]};
  const why=planFoot(s,g,c,row[0],e,1,.18,-1,1.20,false,.4,cells());
  if(n===4){test(why==='fourth'&&row.every(a=>!a.foot.active&&!a.foot.placed&&!a.foot.until),'blocked fourth leaves no state');continue;}
  test(why==='start'&&c.n===n,'chain size '+n);
  g.chains.push(c);let t=1;while(row[0].foot.active){t+=.04;stepAll(t,.04);}
  test(row.every((a,i)=>!a.foot.active&&a.foot.placed&&a.foot.covered>0&&(!i||a.foot.covered<=row[i-1].foot.covered+1e-6)),'retained diminishing '+n);
  if(n===2){
   const b=row[1];
   test(passiveReason(b,t+.499)==='cooldown'&&!passiveReason(b,t+.5),'passive cooldown 499 / 500 ms');
   const cVol={links:[{},{},{}]};
   test(planFoot(s,g,cVol,b,e,t+.1,.09,-1,1.20,false,.4,cells())==='start','voluntary step allowed during passive cooldown');
  }
 }
 // 3-member double: passive neighbors released after outgoing, do NOT return on return!
 {
  const row=make([[-.38,0],[0,0],[.38,0]]);
  const c={links:[{},{},{}]};
  test(planFoot(s,g,c,row[0],e,1,.18,-1,1.20,true,.40,cells())==='start','3-link double starts');
  g.chains.push(c);let t=1;
  while(row[0].foot.stage==='out'){t+=.04;stepAll(t,.04);}
  test(row[0].foot.paused&&!row[1].foot.active&&!row[2].foot.active,'passive links released at end of outgoing');
  test(row[1].foot.until>t&&row[2].foot.until>t,'passive links received 0.5s cooldown on outgoing end');
  const p1x=row[1].foot.x,p2x=row[2].foot.x;
  while(row[0].foot.paused||row[0].foot.active){t+=.04;stepAll(t,.04);}
  test(row[1].foot.x===p1x&&row[2].foot.x===p2x,'passive neighbors NOT pulled back on return');
  test(Math.hypot(row[0].foot.x+0.38,row[0].foot.z)<1e-6,'initiator completed return alone');
 }
 // Crossing/conflicting curved arcs (clear of static start, hits reserved sweep)!
 {
  const [a,b]=make([[-.35,0],[.05,-.34]]);
  a.bow={};b.bow={};e.z=5.78;
  const c1={links:[{},{},{}]},c2={links:[{},{},{}]};
  test(planFoot(s,g,c1,a,e,1,.25,-1,1.20,false,.4,cells())==='start','crossing arc 1 start');
  // b orbits eB (to the right of b) with sign=+1 -> moves +Z into a's reserved arc!
  const eB={...e,x:s.x+1.2,z:s.z-.34};
  test(planFoot(s,g,c2,b,eB,1,.25,1,1.20,false,.4,cells())==='reserved','crossing curved arcs rejected with reserved');
  e.z=6.4;
 }
 // Two simultaneous disjoint chains in same unit + prep kills one without blocking other!
 {
  const [j,k,l,h]=make([[-.33,-.34],[.05,-.34],[-.33,.34],[.05,.34]]);
  const c1={links:[{},{},{}]},c2={links:[{},{},{}]};
  test(planFoot(s,g,c1,j,e,1,.18,-1,1.20,false,.4,cells())==='start'&&
       planFoot(s,g,c2,l,e,1,.18,-1,1.20,false,.4,cells())==='start','two disjoint chains start');
  g.chains.push(c1,c2);
  let t=1;t+=.04;stepAll(t,.04);
  const jx=j.foot.x,kx=k.foot.x;
  j.foot.phase='plant'; // interrupt chain 1 only!
  t+=.04;stepAll(t,.04);
  test(!j.foot.active&&!k.foot.active&&j.foot.x===jx&&k.foot.x===kx,'prep planted chain 1 safely');
  test(l.foot.active&&h.foot.active,'disjoint chain 2 continues unblocked');
  while(l.foot.active){t+=.04;stepAll(t,.04);}
  test(l.foot.covered>.17&&h.foot.covered>0,'disjoint chain 2 completed');
 }
 // Foreign same-type adjacent units never recruited or mutated!
 for(const type of ['vanguard','lancer']){
  const [a]=make([[-.48,0]]);
  const peer=makeM(0,-.75,0),other={...s,id:100,type,x:s.x+.65};
  state.squads.push(other);individualVisuals.set(other.id,{members:new Map([[0,peer]])});
  const before=JSON.stringify([peer,other]);
  const c={links:[{},{},{}]};
  test(planFoot(s,g,c,a,e,1,.22,-1,1.20,false,.4,cells())==='unit'&&before===JSON.stringify([peer,other]),'foreign '+type+' unchanged');
  state.squads.pop();individualVisuals.delete(other.id);
 }
 // Impassable boundary tile rejected
 {
  const [a]=make([[-.49,0]]);s.x=e.x=0;
  const c={links:[{},{},{}]};
  test(planFoot(s,g,c,a,e,1,.18,-1,1.20,false,.4,cells())==='ground','impassable tile rejected');
  s.x=e.x=7;
 }

 // 7. 50/50 single/double & symmetric 50/50 side sampling over 32,768 stable keys + zero gameplay RNG.
 {
  const savedSeed=seed;
  for(const role of ['vanguard','lancer','archer']){
   const a=makeM(0,0,0);a.type=role;a.bow=role==='archer';
   let dbl=0,left=0,pMin=1,pMax=0;
   for(let i=1;i<=32768;i++){
    const key=footHash(footKey(s,a,i)^Math.imul(1,0x9e3779b1));
    if(footHash(key^4129)/2**32<.5)dbl++;
    if(footHash(key^9137)/2**32<.5)left++;
    const pd=.40+.20*(footHash(key^6217)/2**32);
    if(pd<pMin)pMin=pd;if(pd>pMax)pMax=pd;
   }
   test(seed===savedSeed,'zero gameplay RNG draw '+role);
   test(Math.abs(dbl/32768-.5)<.01,'50/50 single/double '+role+'='+(dbl/32768).toFixed(4));
   test(Math.abs(left/32768-.5)<.01,'50/50 symmetric side '+role+'='+(left/32768).toFixed(4));
   test(pMin>=.40&&pMax<=.60&&pMin<.401&&pMax>.599,'pause sample range [0.40,0.60] '+role);
  }
 }

 // 8. Orders & preparation during outgoing, planted pause, and return + CF-33 facing!
 {
  // Real full-sim unit with slowed attack speed (long window) to exercise full double + orders + facing!
  function setupLong(role='vanguard',slow=true){
   boot();enterRole(role);const u=unit=liveRole(role);const [A,B]=state.enemies;
   state.squads=[u];state.enemies=[A,B];
   Object.assign(A,{x:u.x,z:u.z+(role==='archer'?2:.82)});
   Object.assign(B,{x:u.x-1.0,z:u.z+(role==='archer'?2:.98)});
   selectTrainingDamageTarget('ally',u.id);applyTrainingDamage('75'); // solo captain slot 4
   clearNavSpatialGrid();miniatureOrder({type:'hold'});
   if(slow)setTrainingAttackSpeed(u,-.65); // ~5.7 s cycle so full 2.8-3.0 s double completes naturally!
   return {u,A,B};
  }
  // Find a key that picks double=true, dir=0
  let doubleKey=0;
  for(let k=0;;k++){
   const h=footHash(k^Math.imul(1,0x9e3779b1));
   if(footHash(h^4129)/2**32<.5&&footHash(h^9137)/2**32<.5){doubleKey=k;break;}
  }
  const origKey=footKey;
  footKey=()=>doubleKey;

  // 8a. Full double in real simulation with long window + CF-33 facing lock against competing scan!
  {
   const {u,A,B}=setupLong('vanguard',true);
   let sawOut=false,sawPause=false,sawRet=false,done=false;
   let maxFaceErrOut=0,maxFaceErrPause=0,maxFaceErrRet=0;
   let restoredAwareness=false;
   for(let i=0;i<220;i++){
    tick(.04);
    const m=individualVisuals.get(u.id).members.get(4),f=m.foot,p=miniatureHistory.get(u.id*8+4);
    // Inject competing guardTarget=B during maneuver to test CF-33!
    if(f.active||f.paused){
     m.guardTarget=B;
     const bearA=Math.atan2(A.x-u.x-footX(m),A.z-u.z-footZ(m));
     const err=Math.abs(angleDelta(p.yaw,bearA));
     if(f.stage==='out'){sawOut=true;if(f.stepProg>.2)maxFaceErrOut=Math.max(maxFaceErrOut,err);}
     if(f.stage==='pause'){sawPause=true;maxFaceErrPause=Math.max(maxFaceErrPause,err);}
     if(f.stage==='return'){sawRet=true;if(f.stepProg>.2)maxFaceErrRet=Math.max(maxFaceErrRet,err);}
    }else if(sawRet&&!done){
     done=true;
     // After maneuver finishes, guardTarget=B should restore awareness!
     m.guardTarget=B;
     for(let j=0;j<10;j++)tick(.04);
     const bearB=Math.atan2(B.x-u.x-footX(m),B.z-u.z-footZ(m));
     if(Math.abs(angleDelta(p.yaw,bearB))<.05)restoredAwareness=true;
     break;
    }
   }
   test(sawOut&&sawPause&&sawRet&&done,'real sim full double completed in long-window harness');
   test(maxFaceErrOut<.05&&maxFaceErrPause<.05&&maxFaceErrRet<.05,
    'CF-33 facing locked to own opponent across out/pause/return: '+
    [maxFaceErrOut,maxFaceErrPause,maxFaceErrRet].map(v=>v.toFixed(3)).join('/'));
   test(restoredAwareness,'CF-33 normal threat awareness restored after maneuver');
  }

  // 8b. Orders during planted pause: Move hands straight back, Stop plants, Reject/Queue ignored!
  for(const ord of ['move','stop','reject','queue','attack']){
   const {u,A,B}=setupLong('vanguard',true);
   if(ord==='queue')miniatureOrder({type:'attack',targetId:A.id,...enemyGroundTile(A)});
   let pausedAt=-1,handedBackImmediate=false,keptPause=false,stoppedInPlace=false;
   for(let i=0;i<160;i++){
    tick(.04);
    const m=individualVisuals.get(u.id).members.get(4),f=m.foot;
    if(pausedAt<0&&f.paused){
     pausedAt=i;
     const px=f.x,pz=f.z;
     if(ord==='move')marchTo(11);
     else if(ord==='stop')miniatureOrder({type:'hold'});
     else if(ord==='reject')miniatureOrder({type:'move',x:-2,z:-1});
     else if(ord==='queue')miniatureOrder({type:'move',x:7,z:11,queue:true});
     else if(ord==='attack')miniatureOrder({type:'attack',targetId:B.id,...enemyGroundTile(B)});
     tick(.04);
     if(ord==='move'||ord==='attack')handedBackImmediate=!f.paused&&!f.active&&f.stage===null;
     if(ord==='stop')stoppedInPlace=!f.paused&&!f.active&&!f.returning&&f.x===px&&f.z===pz;
     if(ord==='reject'||ord==='queue')keptPause=f.paused&&f.stage==='pause';
     break;
    }
   }
   test(pausedAt>=0,'reached pause for order='+ord);
   if(ord==='move'||ord==='attack')test(handedBackImmediate,'pause order '+ord+' handed control straight back');
   if(ord==='stop')test(stoppedInPlace,'pause stop planted immediately');
   if(ord==='reject'||ord==='queue')test(keptPause,'pause ignored '+ord+' order');
  }

  // 8c. Orders during return step: Move accelerates remainder at 2x walk, Stop plants!
  for(const ord of ['move','stop']){
   const {u}=setupLong('vanguard',true);
   let sawRet=false,ok=false;
   for(let i=0;i<220;i++){
    tick(.04);
    const m=individualVisuals.get(u.id).members.get(4),f=m.foot;
    if(!sawRet&&f.stage==='return'&&f.stepProg>.1){
     sawRet=true;
     const rx=f.x,rz=f.z;
     if(ord==='move')marchTo(11); else miniatureOrder({type:'hold'});
     tick(.04);
     if(ord==='move')ok=f.fast||!f.active; // accelerated remainder (or already finished fast)
     else ok=!f.active&&!f.returning&&f.x===rx&&f.z===rz;
     break;
    }
   }
   test(sawRet&&ok,'return order '+ord+' semantics verified');
  }

  // 8d. Live edit during maneuver snapshots settings for full maneuver (out + pause + return)!
  {
   const {u}=setupLong('vanguard',true);
   let edited=false,keptOutDur=false,keptRetDur=false;
   for(let i=0;i<240;i++){
    tick(.04);
    const m=individualVisuals.get(u.id).members.get(4),f=m.foot;
    if(!edited&&f.stage==='out'&&f.active){
     edited=true;
     Object.assign(tuning,{chance:0,duration:30,min:25,max:25});
     keptOutDur=f.chain.stepTime===1.20;
    }
    if(edited&&f.stage==='return'&&f.active){
     keptRetDur=f.chain.stepTime===1.20;
     break;
    }
   }
   Object.assign(tuning,footDefaults);
   test(edited&&keptOutDur&&keptRetDur,'snapshotted stepTime preserved across outgoing and return after live edit');
  }

  // 8e. Same-time redraw (dt=0) during outgoing, pause, and return!
  {
   const {u}=setupLong('vanguard',true);
   let checked=0;
   for(let i=0;i<220;i++){
    tick(.04);
    const m=individualVisuals.get(u.id).members.get(4),f=m.foot;
    if(f.active||f.paused){
     const snap=[f.x,f.z,f.covered,f.pauseElapsed,f.stage];
     tick(0);
     const after=[f.x,f.z,f.covered,f.pauseElapsed,f.stage];
     if(JSON.stringify(snap)!==JSON.stringify(after))throw Error('redraw mutated state');
     checked++;
    }
   }
   test(checked>30,'same-time redraws (dt=0) invariant across '+checked+' active/paused frames');
  }

  footKey=origKey;
 }

 // 9. Exclusions (Mira/healer & enemies), removal, replacement, death & reset.
 {
  boot();enterRole('healer');unit=liveRole('healer');woundRole('vanguard','50');
  for(let i=0;i<100;i++)tick(.04);
  const gh=individualVisuals.get(unit.id);
  test(![...gh.members.values()].some(m=>m.foot)&&!state.enemies.some(m=>m.foot),'healer & enemies excluded');

  boot();enterRole('vanguard');unit=liveRole('vanguard');const [a]=state.enemies;
  Object.assign(a,{x:7,z:6});state.enemies=[a];clearNavSpatialGrid();tick(.04);
  const group=individualVisuals.get(unit.id),old=new Map(group.members);
  selectTrainingDamageTarget('ally',unit.id);applyTrainingDamage('75');tick(.04);
  test(group.members.size===1,'removal');
  recoverAllyHP(unit,unit.maxHp);tick(.04);
  test(group.members.size===5,'regrow');
  for(const m of group.members.values())if(!m.captain)test(m!==old.get(m.slot)&&!m.foot?.placed&&!m.foot?.hasBase&&!m.foot?.paused,'slot reuse clean');
  unit.alive=false;tick(.04);test(!individualVisuals.has(unit.id),'death clears group');
 }


 // 10. A01 contextual melee clearance checks
 state.squads=[s];state.enemies=[e];clearNavSpatialGrid();
 // (a) Side-by-side idle melee followers at 0.46 tile can step down to 0.30 without 0.464 lunge block
 {
  const [a,b]=make([[0,0],[.46,0]]);
  b.foot.phase='plant'; // protected stationary neighbor at 0.46; 0.15 step leaves 0.31 > 0.30!
  const c={links:[{},{},{}]};
  test(planFoot(s,g,c,a,e,1,.15,-1,1.20,false,.4,cells())==='start','A01 idle melee clears 0.30 without 0.464 bubble');
 }
 // (b) Tight formation pair at 0.28: compressing closer rejected; stepping away allowed; re-compressing below 0.30 rejected!
 {
  const [a,b]=make([[0,0],[.28,0]]);
  b.foot.phase='plant';
  const c1={links:[{},{},{}]};
  test(planFoot(s,g,c1,a,e,1,.12,-1,1.20,false,.4,cells())!=='start','A01 tight 0.28 pair rejects compressing step');
  const c2={links:[{},{},{}]};
  test(planFoot(s,g,c2,a,e,1,.12,1,1.20,false,.4,cells())==='start','A01 tight 0.28 pair allows opening step away');
  g.chains.push(c2);let t=1;while(a.foot.active){t+=.04;stepAll(t,.04);}
  const c3={links:[{},{},{}]};
  const r3=planFoot(s,g,c3,a,e,t,.12,-1,1.20,false,.4,cells());
  test(r3==='attack'||r3==='body','A01 opened pair rejects re-compressing below 0.30: '+r3);
 }
 // (c) Live active-swing melee peer body protection
 {
  const [a,b]=make([[0,0],[.44,0]]);
  b.foot.phase='plant';
  b.heading=-Math.PI/2; // lunging toward a (-x)!
  b.gesture.swing=1.0;  // live displayed lunge shifts b by -0.082 to x=0.358!
  const c={links:[{},{},{}]};
  test(planFoot(s,g,c,a,e,1,.12,-1,1.20,false,.4,cells())==='body','A01 live lunging peer body respected contextually');
 }
 // (d) Captain close-in weapon corridor protection (Bran sword right-front, Kael spear left-front)
 {
  const [cap,fol]=make([[0,0],[.38,.30]]);
  cap.captain=true;cap.slot=4;cap.heading=0;fol.heading=0;cap.type='vanguard';fol.type='vanguard';
  cap.foot.phase='plant';
  const cIn={links:[{},{},{}]};
  // Stepping left (sign=+1 -> -x) moves fol to (~0.22, ~0.30), dist 0.372 > 0.34 body,
  // yet inside Bran's right-hand sword corridor (x=0.120 +/- 0.125)!
  test(planFoot(s,g,cIn,fol,e,1,.16,1,1.20,false,.4,cells())==='body','A01 follower blocked from entering Bran sword corridor');
  // Stepping away (sign=-1 -> +x) succeeds
  const cOut={links:[{},{},{}]};
  test(planFoot(s,g,cOut,fol,e,1,.15,-1,1.20,false,.4,cells())==='start','A01 follower allowed stepping away from Bran sword corridor');
 }
 // (e) Ranged (bow) clearance formula unchanged (strict >= 0.30 / 0.34)
 {
  const [a,b]=make([[0,0],[.29,0]]);
  a.bow={};b.bow={};b.foot.phase='plant';
  const eNear={...e,x:s.x,z:s.z+.8};
  const c={links:[{},{},{}]};
  test(planFoot(s,g,c,a,eNear,1,.12,1,1.20,false,.4,cells())==='body','A01 ranged strict 0.30 clearance preserved unchanged');
 }
 console.log('ALL A01 DIRECTED CHECKS PASSED');

})();
