// P04-C06-A01 vs P04-C06 baseline 45-second melee & ranged comparison harness.
// Measures eligible opportunities, attempts, starts, completions, passive yields,
// rejection breakdown, captain vs ordinary soldier splits, actual % of non-attacking
// time performing footwork (stepping-only and stepping+pause), clearances, and
// authoritative state hash parity.
(()=>{
 const fnv=str=>{let h1=0x811c9dc5,h2=0x01000193;for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);h1=Math.imul(h1^c,0x01000193)>>>0;h2=Math.imul(h2^(c+i),0x85ebca6b)>>>0;}return h1.toString(16).padStart(8,'0')+h2.toString(16).padStart(8,'0');};
 const tag=process.argv[2],isMixed=tag.includes('mixed');
 const out={tag,isMixed,buildId:BENCHMARK_BUILD?.buildId||null,scenarios:{}};

 function runScenario(label,setupFn,duration=45,dt=.04){
  boot();
  const units=setupFn();
  const origChoose=chooseFoot,origEnd=endLinks;
  const stats={};
  const touch=(u,m)=>{
   const k=`${u.type}:${m.captain?'captain':'soldier'}`;
   const s=stats[k]??={role:u.type,kind:m.captain?'captain':'soldier',eligible:0,attempts:0,starts:0,outMeas:0,completions:0,pauses:0,passive:0,rejects:{},nonAtkF:0,stepF:0,moveF:0,slots:{}};
   const sk=`s${m.slot}`;
   s.slots[sk]??={eligible:0,attempts:0,starts:0,completions:0,passive:0,nonAtkF:0,stepF:0,moveF:0};
   return [s,s.slots[sk]];
  };
  chooseFoot=(u,g,m,f,e,cells,t)=>{
   const [S,SL]=touch(u,m);
   S.eligible++;SL.eligible++;
   const res=origChoose(u,g,m,f,e,cells,t);
   if(res!=='miss'){
    S.attempts++;SL.attempts++;
    if(res==='start'){S.starts++;SL.starts++;}
    else S.rejects[res]=(S.rejects[res]||0)+1;
   }
   return res;
  };
  endLinks=(c,t,why,carry=0)=>{
   const stg=c.stage,rows=c.links.slice(0,c.n).map(a=>({u:a.m.foot.owner,m:a.m,cov:a.m.foot.covered}));
   origEnd(c,t,why,carry);
   if(stg==='out'&&rows.length){
    const r0=rows[0],[S,SL]=touch(r0.u,r0.m);
    if(r0.cov>1e-8)S.outMeas++;
    if(why==='finish'){S.completions++;SL.completions++;}
    if(r0.m.foot?.paused)S.pauses++;
    for(let i=1;i<rows.length;i++){
     if(rows[i].cov>1e-8){
      const [SP,SLP]=touch(rows[i].u,rows[i].m);
      SP.passive++;SLP.passive++;
     }
    }
   }
  };

  let minStClr=99,minRendClr=99,unsafeCap=0;
  const authRows=[];
  for(let step=0;state.time<duration;step++){
   for(const u of units)u.hp=u.maxHp;
   for(const e of state.enemies)e.hp=e.maxHp;
   tick(dt);
   if(step%10===0){
    const snap=units.map(u=>[u.id,+u.x.toFixed(4),+u.z.toFixed(4),u.attackCooldown?+u.attackCooldown.toFixed(4):0,u.targetId||0]);
    authRows.push(JSON.stringify(snap));
   }
   for(const u of units){
    const g=individualVisuals.get(u.id);if(!g)continue;
    const ms=[...g.members.values()].filter(m=>!m.isBackup&&!m.isBanner&&!m.support);
    for(const m of ms){
     const [S,SL]=touch(u,m);
     const f=m.foot;
     const attacking=!!(f&&(f.prepare||f.phase==='plant'));
     if(!attacking){
      S.nonAtkF++;SL.nonAtkF++;
      if(f&&f.active){S.stepF++;SL.stepF++;}
      if(f&&(f.active||f.paused)){S.moveF++;SL.moveF++;}
     }
     const p=miniatureHistory.get(u.id*8+m.slot);
     if(m.captain&&p&&p.clear===false)unsafeCap++;
    }
    for(let i=0;i<ms.length;i++)for(let j=i+1;j<ms.length;j++){
     const a=ms[i],b=ms[j];
     const sd=Math.hypot(footX(a)-footX(b),footZ(a)-footZ(b));
     if(a.foot?.placed||b.foot?.placed)minStClr=Math.min(minStClr,sd);
     const pa=miniatureHistory.get(u.id*8+a.slot),pb=miniatureHistory.get(u.id*8+b.slot);
     if(pa&&pb)minRendClr=Math.min(minRendClr,Math.hypot(pa.x-pb.x,pa.z-pb.z));
    }
   }
  }
  chooseFoot=origChoose;endLinks=origEnd;
  for(const S of Object.values(stats)){
   S.stepPct=S.nonAtkF?+(100*S.stepF/S.nonAtkF).toFixed(2):0;
   S.movePct=S.nonAtkF?+(100*S.moveF/S.nonAtkF).toFixed(2):0;
  }
  out.scenarios[label]={
   minStClr:minStClr<90?+minStClr.toFixed(4):null,
   minRendClr:minRendClr<90?+minRendClr.toFixed(4):null,
   unsafeCap,
   authSha:fnv(authRows.join(';')),
   groups:stats
  };
 }

 if(!isMixed){
  // 1. Original C06 45s scenarios (exact coordinates from normal_play.js)
  runScenario('wren_1target_45s',()=>{
   enterRole('archer');const s=unit=liveRole('archer');const [A]=state.enemies;
   state.squads=[s];state.enemies=[A];Object.assign(A,{x:s.x,z:s.z+2});clearNavSpatialGrid();
   miniatureOrder({type:'attack',targetId:A.id,...enemyGroundTile(A)});return [s];
  });
  runScenario('adjacent_melee_2targets_45s',()=>{
   enterRole('vanguard');const sw=liveRole('vanguard'),sp=liveRole('lancer');
   const [A,B]=state.enemies;state.squads=[sw,sp];state.enemies=[A,B];
   Object.assign(A,{x:sw.x+.2,z:sw.z+.7});Object.assign(B,{x:sp.x-.2,z:sp.z+.7});clearNavSpatialGrid();
   unit=sw;miniatureOrder({type:'attack',targetId:A.id,...enemyGroundTile(A)});
   unit=sp;miniatureOrder({type:'attack',targetId:B.id,...enemyGroundTile(B)});return [sw,sp];
  });
  for(const role of ['vanguard','lancer']){
   runScenario('warband_shield_'+role+'_45s',()=>{
    enterRole(role);const s=unit=liveRole(role);const [A,B]=state.enemies;
    state.squads=[s];state.enemies=[A,B];
    Object.assign(A,{x:s.x-.72,z:s.z+.62});Object.assign(B,{x:s.x+.28,z:A.z+.11});
    action(s.id,{type:'formation',key:'shield'});clearNavSpatialGrid();miniatureOrder({type:'hold'});return [s];
   });
  }
  // 2. Sustained 45s pair & standard attack-lane formations (balanced & spear)
  for(const role of ['vanguard','lancer','archer']){
   runScenario('warband_pair_'+role+'_45s',()=>{
    enterRole(role);const s=unit=liveRole(role);const [A,B]=state.enemies;
    state.squads=[s];state.enemies=[A,B];
    Object.assign(A,{x:s.x-.72,z:s.z+(role==='archer'?2:.62)});Object.assign(B,{x:s.x+.76,z:A.z});
    clearNavSpatialGrid();miniatureOrder({type:'hold'});return [s];
   });
  }
  for(const role of ['vanguard','lancer','archer']){
   runScenario('warband_balanced_lane_'+role+'_45s',()=>{
    enterRole(role);const s=unit=liveRole(role);
    tick(0);if(role==='lancer')cycleTargets();attackLane();return [s];
   });
  }
  for(const role of ['vanguard','lancer']){
   runScenario('warband_spear_lane_'+role+'_45s',()=>{
    enterRole(role);const s=unit=liveRole(role);
    controls[26].click();tick(0);if(role==='lancer')cycleTargets();attackLane();return [s];
   });
  }
 }else{
  // Ordinary regiment 45s pair & crowd scenarios
  for(const role of ['vanguard','lancer','archer']){
   runScenario('regiment_pair_'+role+'_45s',()=>{
    enterRole(role);const s=unit=liveRole(role);const [A,B]=state.enemies;
    state.squads=[s];state.enemies=[A,B];
    Object.assign(A,{x:s.x-.72,z:s.z+(role==='archer'?2:.62)});Object.assign(B,{x:s.x+.76,z:A.z});
    clearNavSpatialGrid();miniatureOrder({type:'hold'});return [s];
   });
   runScenario('regiment_crowd_'+role+'_45s',()=>{
    enterRole(role);const s=unit=liveRole(role);const [A,B]=state.enemies;
    state.squads=[s];state.enemies=[A,B];
    Object.assign(A,{x:s.x-.72,z:s.z+(role==='archer'?2:.62)});Object.assign(B,{x:s.x+.28,z:A.z+.11});
    action(s.id,{type:'formation',key:'shield'});clearNavSpatialGrid();miniatureOrder({type:'hold'});return [s];
   });
  }
 }
 console.log(JSON.stringify(out,null,2));
})();
