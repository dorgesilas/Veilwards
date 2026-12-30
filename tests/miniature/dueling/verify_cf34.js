// CF-34 Trial B biomechanical verification: measures lead-foot step,
// double-support weight transfer, trailing-foot gather, mirrored return lead,
// world-space support boot drift, pause lock, passive scaling, interruptions,
// slope contact, and rig reach limits for captains & ordinary followers.
(()=>{
 const tag=process.argv[2],mixed=tag.startsWith('mixed');
 const test=(cond,msg)=>{if(!cond)throw Error('CF34 FAIL: '+msg);};
 const mat=new THREE.Matrix4();
 const results={tag,mixed,cases:[]};

 function measureDouble(role,slot,sign,dist){
  boot();enterRole(role);const s=unit=liveRole(role);const [A,B]=state.enemies;
  const soloMode=(slot===4&&!mixed)||(slot==='flank'&&mixed);
  state.squads=[s];state.enemies=soloMode?[A]:[A,B];
  if(soloMode){
   Object.assign(A,{x:s.x,z:s.z+(role==='archer'?2.2:s.range-.05)});
   selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75');
  }else{
   Object.assign(A,{x:s.x-.72,z:s.z+(role==='archer'?2:.62)});
   Object.assign(B,{x:s.x+.76,z:A.z});
   if(slot==='flank'&&role!=='archer'){selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('50');}
  }
  clearNavSpatialGrid();miniatureOrder({type:'hold'});
  setTrainingAttackSpeed(s,-.75); // long idle window for full double observation
  const keepHp=s.hp;
  const origChance=tuning.chance;tuning.chance=0;
  for(let k=0;k<64;k++){s.hp=keepHp;tick(.04);}
  const g=individualVisuals.get(s.id);
  const tgt=role==='archer'?A:(g.target||A);
  let m;
  if(slot==='flank'){
   for(const v of g.members.values()){
    if(v.captain||v.isBackup||v.isBanner||v.localMoving)continue;
    const probe={links:[{},{},{}]};
    const ok=planFoot(s,g,probe,v,tgt,state.time,dist,sign,1.20,true,.48,occupationNeighborGrid())==='start';
    for(let q=0;q<probe.n;q++){const f=probe.links[q].m.foot;f.active=false;f.chain=null;f.placed=false;f.hasBase=false;}
    if(ok){m=v;break;}
   }
  }else m=g.members.get(slot);
  test(!!m,`found open slot for ${role} slot=${slot} sign=${sign} d=${dist}`);
  const actualSlot=m.slot;
  if(m.foot.active){m.foot.active=false;m.foot.chain=null;g.chains.length=0;}
  m.foot.paused=false;m.foot.hasRet=false;m.foot.placed=false;m.foot.hasBase=false;
  const c={links:[{},{},{}]};
  const res=planFoot(s,g,c,m,tgt,state.time,dist,sign,1.20,true,.48,occupationNeighborGrid());
  test(res==='start',`plan ${role} slot=${actualSlot} sign=${sign} d=${dist} got=${res}`);
  g.chains.push(c);

  const origSub=submitMiniature;
  let prev=null;
  const phaseStats={
   out_lead:{n:0,supDrift:0,rootMove:0,leadLiftMax:0,supLiftMax:0,bodyYMax:-9,bounceMax:0},
   out_shift:{n:0,supDrift:0,leadDrift:0,rootMove:0,bodyMove:0,liftMax:0,bodyYMax:-9},
   out_gather:{n:0,supDrift:0,rootMove:0,trailLiftMax:0,supLiftMax:0,bodyYMax:-9},
   pause:{n:0,lDrift:0,rDrift:0,liftMax:0,bodyMove:0},
   ret_lead:{n:0,supDrift:0,rootMove:0,leadLiftMax:0,supLiftMax:0},
   ret_shift:{n:0,supDrift:0,leadDrift:0,rootMove:0,bodyMove:0,liftMax:0},
   ret_gather:{n:0,supDrift:0,rootMove:0,trailLiftMax:0,supLiftMax:0}
  };
  let outLead=0,retLead=0,maxSegLen=0,maxCoatSpread=0,redrawExact=true;

  submitMiniature=(u,i,mm,gx,gz,t,mr)=>{
   const bootStart=miniBoots.count,legStart=typeof captainLegs!=='undefined'?captainLegs.count:0;
   const bodyBatch=i===4&&mm.captain&&typeof captainBodies!=='undefined'?captainBodies[u.type]:miniKits[u.type].body;
   const bodyStart=bodyBatch.count;
   origSub(u,i,mm,gx,gz,t,mr);
   if(u!==s||i!==actualSlot)return;
   const p=miniatureHistory.get(u.id*8+i),f=mm.foot;
   miniBoots.getMatrixAt(bootStart,mat);
   const lx=mat.elements[12],ly=mat.elements[13],lz=mat.elements[14];
   miniBoots.getMatrixAt(bootStart+1,mat);
   const rx=mat.elements[12],ry=mat.elements[13],rz=mat.elements[14];
   bodyBatch.getMatrixAt(bodyStart,mat);
   const bx=mat.elements[12],by=mat.elements[13],bz=mat.elements[14];

   if(i===4&&mm.captain&&typeof captainLegs!=='undefined'&&captainLegs.count>=legStart+4){
    for(let q=0;q<4;q++){
     captainLegs.getMatrixAt(legStart+q,mat);
     const sy=Math.hypot(mat.elements[4],mat.elements[5],mat.elements[6]);
     const sz=(typeof fieldBand==='function'&&fieldBand(u))?captainPercent/100:1;
     maxSegLen=Math.max(maxSegLen,sy/sz);
    }
   }else{
    maxCoatSpread=Math.max(maxCoatSpread,
     Math.abs((-.031+(p.wfLX||0))-(p.wfBodyX||0)),
     Math.abs(( .031+(p.wfRX||0))-(p.wfBodyX||0)));
   }

   const stg=f.stage==='return'?'ret':f.stage==='out'?'out':f.paused?'pause':null;
   if(stg==='out'&&p.wfLead)outLead=p.wfLead;
   if(stg==='ret'&&p.wfLead)retLead=p.wfLead;

   if(prev&&stg){
    const rMove=Math.hypot(p.x-prev.px,p.z-prev.pz);
    const bMove=Math.hypot(bx-prev.bx,bz-prev.bz);
    const lMove=Math.hypot(lx-prev.lx,lz-prev.lz);
    const rBMove=Math.hypot(rx-prev.rx,rz-prev.rz);
    if(stg==='pause'&&prev.stg==='pause'){
     const S=phaseStats.pause;S.n++;
     S.lDrift+=lMove;S.rDrift+=rBMove;S.bodyMove+=bMove;
     S.liftMax=Math.max(S.liftMax,p.leftLift+(p.wfLLift||0),p.rightLift+(p.wfRLift||0));
    }else if((stg==='out'||stg==='ret')&&p.wfPhase&&prev.wfPhase===p.wfPhase&&prev.stg===stg){
     const key=stg+'_'+p.wfPhase;
     const S=phaseStats[key];
     const lead=p.wfLead;
     const leadLift=lead>0?(p.wfRLift||0):(p.wfLLift||0);
     const trailLift=lead>0?(p.wfLLift||0):(p.wfRLift||0);
     const leadMove=lead>0?rBMove:lMove;
     const trailMove=lead>0?lMove:rBMove;
     S.n++;S.rootMove+=rMove;
     if(p.wfPhase==='lead'){
      S.supDrift+=trailMove;S.leadLiftMax=Math.max(S.leadLiftMax,leadLift);
      S.supLiftMax=Math.max(S.supLiftMax,trailLift);
      if(S.bodyYMax!==undefined){S.bodyYMax=Math.max(S.bodyYMax,p.wfBodyY||0);S.bounceMax=Math.max(S.bounceMax,p.bounce||0);}
     }else if(p.wfPhase==='shift'){
      S.supDrift+=trailMove;S.leadDrift+=leadMove;S.bodyMove+=bMove;
      S.liftMax=Math.max(S.liftMax,leadLift,trailLift);
      if(S.bodyYMax!==undefined)S.bodyYMax=Math.max(S.bodyYMax,p.wfBodyY||0);
     }else if(p.wfPhase==='gather'){
      S.supDrift+=leadMove;S.trailLiftMax=Math.max(S.trailLiftMax,trailLift);
      S.supLiftMax=Math.max(S.supLiftMax,leadLift);
      if(S.bodyYMax!==undefined)S.bodyYMax=Math.max(S.bodyYMax,p.wfBodyY||0);
     }
    }
   }
   prev={px:p.x,pz:p.z,bx,by,bz,lx,ly,lz,rx,ry,rz,stg,wfPhase:p.wfPhase};
  };

  for(let k=0;k<90&&(m.foot.active||m.foot.paused);k++){
   s.hp=keepHp;
   tick(.04);
   // Verify same-time redraw (dt=0) invariance mid-step!
   if(k===10||k===20||k===35||k===55){
    const p=miniatureHistory.get(s.id*8+actualSlot);
    const snap=[p.wfBodyX,p.wfBodyY,p.wfLX,p.wfRX,p.wfLLift,p.wfRLift];
    tick(0);
    const after=[p.wfBodyX,p.wfBodyY,p.wfLX,p.wfRX,p.wfLLift,p.wfRLift];
    if(JSON.stringify(snap)!==JSON.stringify(after))redrawExact=false;
   }
  }
  submitMiniature=origSub;
  tuning.chance=origChance;

  const expectReturn=!(slot==='flank'&&!mixed&&role!=='archer'&&m.foot.returnSkip==='body');
  if(expectReturn){
   test(outLead!==0&&retLead===-outLead,`mirrored lead on return: ${role} slot=${actualSlot} out=${outLead} ret=${retLead} skip=${m.foot.returnSkip}`);
   test(phaseStats.ret_lead.leadLiftMax>.015&&phaseStats.ret_shift.liftMax===0&&phaseStats.ret_gather.trailLiftMax>.012,`return has full 2nd weight transfer`);
  }else{
   test(outLead!==0,`outward lead active on ${role} slot=${actualSlot}`);
  }
  test(phaseStats.out_lead.leadLiftMax>.015&&phaseStats.out_lead.supLiftMax===0,`out lead lifts lead only`);
  test(phaseStats.out_shift.liftMax===0&&phaseStats.out_shift.bodyMove>0,`out shift both feet grounded while body shifts`);
  test(phaseStats.out_gather.trailLiftMax>.012&&phaseStats.out_gather.supLiftMax===0,`out gather lifts trail only`);
  test(phaseStats.out_lead.bounceMax===0&&phaseStats.out_lead.bodyYMax<=1e-9,`no whole-body upward bounce`);
  test(phaseStats.pause.n>=8&&phaseStats.pause.lDrift<1e-6&&phaseStats.pause.rDrift<1e-6&&phaseStats.pause.liftMax===0,`pause boots locked zero drift`);
  test(redrawExact,`dt=0 redraw exact`);

  const ratio=(num,den)=>den>1e-6?+(num/den).toFixed(3):0;
  results.cases.push({
   role,slot:actualSlot,captain:actualSlot===4&&!mixed,sign,dist,outLead,retLead,returnSkip:m.foot.returnSkip||null,
   outLeadSupDrift:+phaseStats.out_lead.supDrift.toFixed(4),
   outLeadSupRatio:ratio(phaseStats.out_lead.supDrift,phaseStats.out_lead.rootMove),
   outShiftSupRatio:ratio(phaseStats.out_shift.supDrift,phaseStats.out_shift.rootMove),
   outShiftLeadRatio:ratio(phaseStats.out_shift.leadDrift,phaseStats.out_shift.rootMove),
   outShiftBodyMove:+phaseStats.out_shift.bodyMove.toFixed(4),
   outGatherSupRatio:ratio(phaseStats.out_gather.supDrift,phaseStats.out_gather.rootMove),
   pauseDrift:+(phaseStats.pause.lDrift+phaseStats.pause.rDrift).toFixed(6),
   retLeadSupRatio:ratio(phaseStats.ret_lead.supDrift,phaseStats.ret_lead.rootMove),
   retGatherSupRatio:ratio(phaseStats.ret_gather.supDrift,phaseStats.ret_gather.rootMove),
   maxCaptainLegSeg:+maxSegLen.toFixed(5),
   maxFollowerCoatSpread:+maxCoatSpread.toFixed(5)
  });
 }

 // Exercise captains (Bran, Kael, Wren) & natural flank followers on left/right leads
 for(const role of ['vanguard','lancer','archer']){
  if(!mixed){
   measureDouble(role,4,-1,.15);
   measureDouble(role,4, 1,.18);
  }
  measureDouble(role,'flank',-1,.12);
  measureDouble(role,'flank', 1,.18);
 }

 // Test tiny passive yield scaling (0.03 tile) -> gentle lift, no lunge!
 {
  boot();enterRole('vanguard');const s=unit=liveRole('vanguard');const [A,B]=state.enemies;
  state.squads=[s];state.enemies=[A,B];Object.assign(A,{x:s.x-.72,z:s.z+.62});Object.assign(B,{x:s.x+.76,z:A.z});
  clearNavSpatialGrid();miniatureOrder({type:'hold'});setTrainingAttackSpeed(s,-.75);
  const origChance=tuning.chance;tuning.chance=0;for(let k=0;k<64;k++){s.hp=s.maxHp;tick(.04);}tuning.chance=origChance;
  const g=individualVisuals.get(s.id),tgt=g.target||A;
  let m;
  for(const v of g.members.values()){
   if(v.captain||v.isBackup||v.isBanner||v.localMoving)continue;
   const probe={links:[{},{},{}]};
   const ok=planFoot(s,g,probe,v,tgt,state.time,.03,-1,1.20,false,.4,occupationNeighborGrid())==='start';
   for(let q=0;q<probe.n;q++){const f=probe.links[q].m.foot;f.active=false;f.chain=null;f.placed=false;f.hasBase=false;}
   if(ok){m=v;break;}
  }
  test(!!m,'found follower for tiny yield test');
  const c={links:[{},{},{}]};
  planFoot(s,g,c,m,tgt,state.time,.03,-1,1.20,false,.4,occupationNeighborGrid());g.chains.push(c);
  let maxLift=0,maxSpread=0;
  for(let k=0;k<30&&m.foot.active;k++){
   s.hp=s.maxHp;tick(.04);
   const p=miniatureHistory.get(s.id*8+m.slot);
   maxLift=Math.max(maxLift,p.wfLLift||0,p.wfRLift||0);
   maxSpread=Math.max(maxSpread,Math.abs((p.wfRX||0)-(p.wfLX||0)));
  }
  test(maxLift<.006&&maxSpread<.04,'tiny 0.03 yield gentle lift='+maxLift.toFixed(4)+' spread='+maxSpread.toFixed(4));
  results.tinyYield={slot:m.slot,maxLift:+maxLift.toFixed(5),maxSpread:+maxSpread.toFixed(5)};
 }

 // Test mid-step interruption -> smooth decay, rapid foot plant, zero single-frame snap!
 {
  boot();enterRole('vanguard');const s=unit=liveRole('vanguard');const [A]=state.enemies;
  state.squads=[s];state.enemies=[A];Object.assign(A,{x:s.x,z:s.z+s.range-.05});
  selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75');
  clearNavSpatialGrid();miniatureOrder({type:'hold'});
  setTrainingAttackSpeed(s,-.75);
  const origChance=tuning.chance;tuning.chance=0;for(let k=0;k<64;k++){s.hp=Math.max(s.hp,s.maxHp*.25);tick(.04);}tuning.chance=origChance;
  const g=individualVisuals.get(s.id),m=[...g.members.values()][0];
  const c={links:[{},{},{}]};
  planFoot(s,g,c,m,A,state.time,.16,-1,1.20,false,.4,occupationNeighborGrid());g.chains.push(c);
  for(let k=0;k<6;k++){s.hp=Math.max(s.hp,s.maxHp*.25);tick(.04);} // mid lead-lift (u ~ 0.20)
  const p=miniatureHistory.get(s.id*8+m.slot);
  const beforeLift=p.wfRLift,beforeRX=p.wfRX;
  miniatureOrder({type:'hold'}); // Stop interrupts mid-step!
  tick(.04);
  const after1Lift=p.wfRLift,after1RX=p.wfRX;
  for(let k=0;k<8;k++)tick(.04);
  const settled=Math.abs(p.wfRX)<.002&&Math.abs(p.wfRLift)<.001;
  test(beforeLift>.01&&after1Lift<beforeLift*.5&&Math.abs(after1RX)>0&&Math.abs(after1RX)<Math.abs(beforeRX)&&settled,
   'smooth mid-step interruption blend without snap');
  results.interruptBlend={slot:m.slot,beforeLift:+beforeLift.toFixed(4),after1Lift:+after1Lift.toFixed(4),
   beforeRX:+beforeRX.toFixed(4),after1RX:+after1RX.toFixed(4),settled};
 }

 console.log(JSON.stringify(results,null,2));
})();
