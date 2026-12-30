// Checkpoint 1: Baseline investigation on pinned P04-C05 (Warband & Regiment).
// Measures:
// 1. Recovery-to-next-preparation windows per role, roster, captain/follower.
// 2. Crowded Warband shield (45s) exact rejection & first-blocker breakdown.
// 3. Existing follower & captain leg/boot transforms, rig reach, and boot drift.
(()=>{
 const tag=process.argv[2],mixed=tag.startsWith('mixed');
 const out={tag,mixed,timing:{},crowded:{},rig:{}};

 function stats(arr){
  if(!arr.length)return {n:0};
  const s=[...arr].sort((a,b)=>a-b);
  const q=p=>s[Math.min(s.length-1,Math.floor(p*(s.length-1)))];
  return {
   n:s.length,
   min:+s[0].toFixed(3),
   p25:+q(.25).toFixed(3),
   median:+q(.5).toFixed(3),
   p75:+q(.75).toFixed(3),
   p90:+q(.9).toFixed(3),
   max:+s[s.length-1].toFixed(3),
   ge120:s.filter(v=>v>=1.20-1e-6).length,
   ge160:s.filter(v=>v>=1.60-1e-6).length,
   ge180:s.filter(v=>v>=1.80-1e-6).length,
   ge280:s.filter(v=>v>=2.80-1e-6).length,
   ge300:s.filter(v=>v>=3.00-1e-6).length
  };
 }

 // --- 1. Timing windows (recovery-end to next preparation) ---
 function measureTiming(label,setupFn,duration,dt=.04){
  boot();
  const units=setupFn();
  const trackers=new Map();
  const rows=[];
  const origCF=combatFootwork;
  // Disable footwork? No! Measure WITH C05 active (and we also check with C05 disabled)
  for(let step=0;state.time<duration;step++){
   tick(dt);
   const t=state.time;
   for(const u of units){
    const g=individualVisuals.get(u.id);
    if(!g)continue;
    for(const m of g.members.values()){
     if(m.isBackup||m.isBanner||m.support)continue;
     const k=u.id+':'+m.slot;
     let tr=trackers.get(k);
     if(!tr){
      tr={role:u.type,slot:m.slot,captain:!!m.captain,state:'idle',prepAt:null,recAt:null,
          fired:false,seenCue:null,windows:[],cycles:[],attacks:[],stepDurations:[],stepDists:[]};
      trackers.set(k,tr);
     }
     const b=m.bow,beat=m.captain&&!b?captainBeats.get(u):null;
     const cue=b?b.shot:beat||m.response;
     const prep=b?!!(b.pending||b.emit):beat?(!beat.closed&&t-beat.at<.44):!!m.response;
     const busy=prep||(b?!!b.pull:!beat&&!!m.gesture.swing);
     if(prep&&cue!==tr.seenCue){
      if(tr.prepAt!==null)tr.cycles.push(t-tr.prepAt);
      if(tr.recAt!==null){
       tr.windows.push(t-tr.recAt);
       tr.recAt=null;
      }
      tr.seenCue=cue;tr.prepAt=t;tr.fired=false;tr.state='attack';
     }
     if(tr.state==='attack'){
      if(b?b.released===tr.seenCue:beat?t-tr.seenCue.at>=.20&&prep:m.responseStart&&m.gesture.swing>0)tr.fired=true;
      if(!busy){
       if(tr.fired){
        tr.attacks.push(t-tr.prepAt);
        tr.recAt=t;
       }
       tr.state='idle';
      }
     }
    }
   }
  }
  // Summarize by role + captain/follower
  const byBucket={};
  for(const tr of trackers.values()){
   const bKey=tr.role+(tr.captain?'_captain':'_follower');
   const B=byBucket[bKey]??={windows:[],cycles:[],attacks:[],slots:new Set(),trailingIdle:[]};
   B.slots.add(tr.slot);
   B.windows.push(...tr.windows);
   B.cycles.push(...tr.cycles);
   B.attacks.push(...tr.attacks);
   if(tr.recAt!==null)B.trailingIdle.push(+(state.time-tr.recAt).toFixed(3));
  }
  const summary={};
  for(const [k,B] of Object.entries(byBucket)){
   summary[k]={
    slots:[...B.slots].sort((a,b)=>a-b),
    recoveryToNextPrep:stats(B.windows),
    prepToNextPrep:stats(B.cycles),
    attackDuration:stats(B.attacks),
    trailingOpenCount:B.trailingIdle.length
   };
  }
  out.timing[label]=summary;
 }

 // Scenario A: Owner 09:24 Wren vs 1 target (45s)
 if(!mixed){
  measureTiming('wren_1target_45s',()=>{
   enterRole('archer');const s=unit=liveRole('archer');
   const [A]=state.enemies;state.squads=[s];state.enemies=[A];
   Object.assign(A,{x:s.x,z:s.z+2});clearNavSpatialGrid();
   miniatureOrder({type:'attack',targetId:A.id,...enemyGroundTile(A)});
   return [s];
  },45);
  // Scenario B: Owner 09:25 Adjacent sword + spear Warbands vs 2 targets (45s)
  measureTiming('adjacent_melee_2targets_45s',()=>{
   enterRole('vanguard');const sw=liveRole('vanguard'),sp=liveRole('lancer');
   const [A,B]=state.enemies;state.squads=[sw,sp];state.enemies=[A,B];
   Object.assign(A,{x:sw.x+.2,z:sw.z+.7});Object.assign(B,{x:sp.x-.2,z:sp.z+.7});
   clearNavSpatialGrid();
   unit=sw;miniatureOrder({type:'attack',targetId:A.id,...enemyGroundTile(A)});
   unit=sp;miniatureOrder({type:'attack',targetId:B.id,...enemyGroundTile(B)});
   return [sw,sp];
  },45);
 }

 // Scenario C: Matched pair (45s) and crowd shield (45s) for all 3 roles
 for(const role of ['vanguard','lancer','archer']){
  for(const name of ['pair','crowd']){
   measureTiming(role+'_'+name+'_45s',()=>{
    enterRole(role);const s=unit=liveRole(role);const [A,B]=state.enemies;
    state.squads=[s];state.enemies=[A,B];
    Object.assign(A,{x:s.x-.72,z:s.z+(role==='archer'?2:.62)});
    Object.assign(B,{x:s.x+(name==='crowd'?.28:.76),z:A.z+(name==='crowd'?.11:0)});
    if(name==='crowd')action(s.id,{type:'formation',key:'shield'});
    clearNavSpatialGrid();miniatureOrder({type:'hold'});
    return [s];
   },45);
  }
 }

 // --- 2. Crowded Warband shield first-blocker audit (45s) ---
 for(const role of ['vanguard','lancer']){
  boot();enterRole(role);const s=unit=liveRole(role);const [A,B]=state.enemies;
  state.squads=[s];state.enemies=[A,B];
  Object.assign(A,{x:s.x-.72,z:s.z+.62});
  Object.assign(B,{x:s.x+.28,z:A.z+.11});
  action(s.id,{type:'formation',key:'shield'});
  clearNavSpatialGrid();miniatureOrder({type:'hold'});

  const origPlan=planFoot,origChoose=chooseFoot;
  const fullReasons={},shortReasons={},blockerDetail={},bySlot={};
  let attempts=0,starts=0,fullCalls=0;
  let lastCtx=null;
  planFoot=(u,g,c,m,e,t,d,grid)=>{
   const res=origPlan(u,g,c,m,e,t,d,grid);
   const isFull=lastCtx&&lastCtx.calls===0;
   if(lastCtx)lastCtx.calls++;
   const map=isFull?fullReasons:shortReasons;
   map[res]=(map[res]||0)+1;
   if(res!=='start'&&isFull){
    // Diagnose exact first blocker detail!
    const tmp={u:c.u,v:c.v,links:[{},{},{}],n:0};
    putLink(tmp,m,e,d);
    const pWhy=propagate(g,tmp,t);
    let detail=pWhy?'prop:'+pWhy:null;
    if(!detail){
     for(let i=0;i<tmp.n;i++){
      const a=tmp.links[i];
      const bw=footBoundary(u,g,a);
      if(bw){detail='bound['+i+']:'+bw;break}
      for(const p of g.members.values()){
       if(p!==a.m){
        const pw=footPeer(u,a,tmp,u,p);
        if(pw){detail='peer['+i+'->'+p.slot+']:'+pw;break}
       }
      }
      if(detail)break;
     }
     if(!detail)detail='grid:'+res;
    }
    blockerDetail[detail]=(blockerDetail[detail]||0)+1;
   }
   return res;
  };
  chooseFoot=(u,g,m,f,e,cells,t)=>{
   attempts++;
   lastCtx={calls:0};
   const res=origChoose(u,g,m,f,e,cells,t);
   lastCtx=null;
   if(res==='start')starts++;
   const sb=bySlot[m.slot]??={attempts:0,starts:0,reasons:{}};
   sb.attempts++;if(res==='start')sb.starts++;else sb.reasons[res]=(sb.reasons[res]||0)+1;
   return res;
  };

  for(let step=0;state.time<45;step++)tick(.04);
  planFoot=origPlan;chooseFoot=origChoose;
  // Also snapshot final member offsets & inter-member distances in shield formation
  const g=individualVisuals.get(s.id);
  const pos=[...g.members.values()].map(m=>({
   slot:m.slot,captain:!!m.captain,
   x:+footX(m).toFixed(4),z:+footZ(m).toFixed(4),
   r:+Math.hypot(footX(m),footZ(m)).toFixed(4),
   offX:+m.off.x.toFixed(4),offZ:+m.off.z.toFixed(4),
   anchored:!!m.anchored,localMoving:!!m.localMoving,
   post:!!m.post,landing:!!m.landing
  }));
  const pairDists=[];
  for(let i=0;i<pos.length;i++)for(let j=i+1;j<pos.length;j++){
   const d=Math.hypot(pos[i].x-pos[j].x,pos[i].z-pos[j].z);
   pairDists.push({pair:pos[i].slot+'-'+pos[j].slot,d:+d.toFixed(4)});
  }
  out.crowded[role]={attempts,starts,fullReasons,shortReasons,blockerDetail,bySlot,
   minPairDist:Math.min(...pairDists.map(p=>p.d)),pairDists,positions:pos};
 }

 // --- 3. Leg articulation & C05 boot drift audit ---
 for(const role of ['vanguard','lancer','archer']){
  boot();enterRole(role);const s=unit=liveRole(role);const [A,B]=state.enemies;
  state.squads=[s];state.enemies=[A,B];
  Object.assign(A,{x:s.x-.72,z:s.z+(role==='archer'?2:.62)});
  Object.assign(B,{x:s.x+.76,z:A.z});
  clearNavSpatialGrid();miniatureOrder({type:'hold'});

  const prevBoots=new Map();
  const mat=new THREE.Matrix4();
  const origSub=submitMiniature;
  const roleRig={
   role,
   captainSize:typeof fieldBand==='function'&&fieldBand(s)?captainPercent/100:1,
   followerSize:typeof fieldBand==='function'&&fieldBand(s)?followerPercent/100:1,
   stepsSampled:0,
   maxFootDriftWhileMoving:{captain:0,follower:0},
   maxSideOffset:{captain:0,follower:0},
   maxStrideOffset:{captain:0,follower:0},
   maxLift:{captain:0,follower:0},
   maxGaitDuringStep:{captain:0,follower:0},
   bootSpeedRatioSamples:{captain:[],follower:[]}
  };
  submitMiniature=(u,i,m,gx,gz,t,mr)=>{
   const bootBefore=miniBoots.count;
   origSub(u,i,m,gx,gz,t,mr);
   if(u!==s||m.isBackup||m.isBanner||m.support)return;
   const p=miniatureHistory.get(u.id*8+i);
   const f=m.foot;
   if(miniBoots.count<bootBefore+2)return;
   miniBoots.getMatrixAt(bootBefore,mat);
   const lx=mat.elements[12],ly=mat.elements[13],lz=mat.elements[14];
   miniBoots.getMatrixAt(bootBefore+1,mat);
   const rx=mat.elements[12],ry=mat.elements[13],rz=mat.elements[14];
   const prev=prevBoots.get(i);
   const kind=m.captain?'captain':'follower';
   if(prev&&f?.active){
    roleRig.stepsSampled++;
    const rootMove=Math.hypot(p.x-prev.px,p.z-prev.pz);
    const lMove=Math.hypot(lx-prev.lx,lz-prev.lz);
    const rMove=Math.hypot(rx-prev.rx,rz-prev.rz);
    const supportMove=Math.min(lMove,rMove);
    if(rootMove>1e-5){
     roleRig.bootSpeedRatioSamples[kind].push(+(supportMove/rootMove).toFixed(3));
     roleRig.maxFootDriftWhileMoving[kind]=Math.max(roleRig.maxFootDriftWhileMoving[kind],+supportMove.toFixed(5));
    }
    roleRig.maxSideOffset[kind]=Math.max(roleRig.maxSideOffset[kind],+Math.abs(p.side||0).toFixed(5));
    roleRig.maxStrideOffset[kind]=Math.max(roleRig.maxStrideOffset[kind],+Math.abs(p.stride||0).toFixed(5));
    roleRig.maxLift[kind]=Math.max(roleRig.maxLift[kind],+Math.max(p.leftLift||0,p.rightLift||0).toFixed(5));
    roleRig.maxGaitDuringStep[kind]=Math.max(roleRig.maxGaitDuringStep[kind],+(p.gait||0).toFixed(4));
   }
   prevBoots.set(i,{px:p.x,pz:p.z,lx,ly,lz,rx,ry,rz});
  };
  for(let step=0;state.time<10;step++)tick(.04);
  submitMiniature=origSub;
  roleRig.supportDriftRatioMedian={
   captain:stats(roleRig.bootSpeedRatioSamples.captain),
   follower:stats(roleRig.bootSpeedRatioSamples.follower)
  };
  delete roleRig.bootSpeedRatioSamples;
  out.rig[role]=roleRig;
 }

 console.log(JSON.stringify(out,null,2));
})();
