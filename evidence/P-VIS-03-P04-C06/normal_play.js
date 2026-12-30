// Shipped Warband Training Solo normal-play audit (09:24 Wren vs 1 target,
// 09:25 adjacent sword+spear Warbands vs 2 targets, 45s crowded shield blocker
// breakdown, named member timelines, and directed long-window full double rate).
(()=>{
 const out={};

 function runScenario(label,setupFn,duration,dt=.04,slowCadence=false){
  boot();
  const units=setupFn();
  if(slowCadence)for(const u of units)setTrainingAttackSpeed(u,-.75);
  const origChoose=chooseFoot,origRet=planReturn,origEnd=endLinks,origPEnd=endPause,origPlan=planFoot;
  const members={},rejects={},firstBlocker={},timelines={};
  const touch=(u,m)=>{
   const k=`${u.type}#${u.id}:s${m.slot}${m.captain?'(cap)':''}`;
   return members[k]??={role:u.type,slot:m.slot,captain:!!m.captain,attempts:0,single:0,double:0,
    res:0,shortened:0,outMeas:0,outZero:0,outFin:0,pauses:0,retAtt:0,retSt:0,retFin:0,
    retSkips:{},passMoves:0,maxBase:0,maxRadErr:0,outDurs:[],outDists:[],retDurs:[],retDists:[],
    interrupts:{},pauseInts:{}};
  };
  let lastCtx=null;
  planFoot=(u,g,c,m,e,t,d,sign,st,dbl,pd,grid)=>{
   const res=origPlan(u,g,c,m,e,t,d,sign,st,dbl,pd,grid);
   if(lastCtx&&lastCtx.calls===0&&res!=='start'){
    const tmp={links:[{},{},{}],n:0};
    const ox=footX(m),oz=footZ(m),rx=u.x+ox-e.x,rz=u.z+oz-e.z,R=Math.hypot(rx,rz);
    if(R>=1e-4){
     const th0=Math.atan2(rx,rz),dTh=sign*(d/R);
     const ex=e.x+R*Math.sin(th0+dTh)-u.x,ez=e.z+R*Math.cos(th0+dTh)-u.z;
     const cl=Math.hypot(ex-ox,ez-oz);
     if(cl>=1e-8){
      tmp.u=(ex-ox)/cl;tmp.v=(ez-oz)/cl;
      putArcLink(u,tmp,m,e,e.x,e.z,R,th0,dTh,d);
      const pw=propagate(u,g,tmp,t);
      let det=pw?'prop:'+pw:null;
      if(!det){
       for(let i=0;i<tmp.n;i++){
        const a=tmp.links[i];
        const bw=footBoundary(u,g,a);
        if(bw){det=`bound[${i}]:${bw}`;break;}
        for(const p of g.members.values()){
         if(p!==a.m){const rw=footPeer(u,a,tmp,u,p);if(rw){det=`peer[${i}->${p.slot}]:${rw}`;break;}}
        }
        if(det)break;
       }
       if(!det)det='grid:'+res;
      }
      firstBlocker[det]=(firstBlocker[det]||0)+1;
     }
    }
   }
   if(lastCtx)lastCtx.calls++;
   return res;
  };
  chooseFoot=(u,g,m,f,e,cells,t)=>{
   lastCtx={calls:0};
   const res=origChoose(u,g,m,f,e,cells,t);
   lastCtx=null;
   const B=touch(u,m);
   if(res!=='miss'){
    B.attempts++;if(f.double)B.double++;else B.single++;
    if(res==='start'){
     B.res++;if(f.shortened)B.shortened++;
     const tk=`${u.type}:s${m.slot}`;
     (timelines[tk]??=[]).push({t:+t.toFixed(2),ev:'out_start',dbl:!!f.double,dir:f.direction,d:+f.stepDist.toFixed(4),links:f.chain.n});
    }else rejects[res]=(rejects[res]||0)+1;
   }
   return res;
  };
  planReturn=(u,g,m,f,t,grid)=>{
   const res=origRet(u,g,m,f,t,grid);
   const B=touch(u,m);
   B.retAtt++;
   const tk=`${u.type}:s${m.slot}`;
   if(res==='start'){
    B.retSt++;
    (timelines[tk]??=[]).push({t:+t.toFixed(2),ev:'ret_start',d:+f.stepDist.toFixed(4)});
   }else{
    B.retSkips[res]=(B.retSkips[res]||0)+1;
    (timelines[tk]??=[]).push({t:+t.toFixed(2),ev:'ret_skip',why:res});
   }
   return res;
  };
  endLinks=(c,t,why,carry=0)=>{
   const init=c.links[0]?.m,stg=c.stage,born=c.born;
   const rows=c.links.slice(0,c.n).map(a=>({
    u:a.m.foot.owner,m:a.m,cov:a.m.foot.covered,
    base:a.m.foot.hasBase?Math.hypot(a.m.foot.x-a.m.foot.baseX,a.m.foot.z-a.m.foot.baseZ):0,
    radErr:a.arc?Math.abs(Math.hypot(a.m.foot.owner.x+a.m.foot.x-a.px,a.m.foot.owner.z+a.m.foot.z-a.pz)-a.R):0
   }));
   origEnd(c,t,why,carry);
   if(init){
    const B=touch(init.foot.owner,init),r0=rows[0];
    B.maxBase=Math.max(B.maxBase,r0.base);B.maxRadErr=Math.max(B.maxRadErr,r0.radErr);
    const tk=`${init.foot.owner.type}:s${init.slot}`;
    if(stg==='out'){
     if(r0.cov>1e-8){B.outMeas++;B.outDurs.push(+(t-born).toFixed(3));B.outDists.push(+r0.cov.toFixed(4));}
     else B.outZero++;
     if(why==='finish')B.outFin++; else B.interrupts[why]=(B.interrupts[why]||0)+1;
     if(init.foot.paused)B.pauses++;
     (timelines[tk]??=[]).push({t:+t.toFixed(2),ev:'out_end',why,dur:+(t-born).toFixed(3),cov:+r0.cov.toFixed(4),paused:!!init.foot.paused});
     for(const rp of rows.slice(1)){
      const BP=touch(rp.u,rp.m);
      if(rp.cov>1e-8)BP.passMoves++;
      BP.maxBase=Math.max(BP.maxBase,rp.base);
     }
    }else if(stg==='return'){
     if(why==='finish'){B.retFin++;B.retDurs.push(+(t-born).toFixed(3));B.retDists.push(+r0.cov.toFixed(4));}
     else B.interrupts['ret:'+why]=(B.interrupts['ret:'+why]||0)+1;
     (timelines[tk]??=[]).push({t:+t.toFixed(2),ev:'ret_end',why,dur:+(t-born).toFixed(3),cov:+r0.cov.toFixed(4)});
    }
   }
  };
  endPause=(f,t,why)=>{
   const m=f.owner?[...individualVisuals.get(f.owner.id).members.values()].find(v=>v.foot===f):null;
   const pe=f.pauseElapsed||0;
   origPEnd(f,t,why);
   if(m){
    const B=touch(f.owner,m);
    B.pauseInts[why]=(B.pauseInts[why]||0)+1;
    const tk=`${f.owner.type}:s${m.slot}`;
    (timelines[tk]??=[]).push({t:+t.toFixed(2),ev:'pause_end',why,pe:+pe.toFixed(3)});
   }
  };

  let minClr=99;
  for(let step=0;state.time<duration;step++){
   for(const u of units)u.hp=u.maxHp; // keep sustained 45s observation alive
   for(const e of state.enemies)e.hp=e.maxHp;
   tick(dt);
   for(const u of units){
    const g=individualVisuals.get(u.id);
    if(!g)continue;
    const arr=[...g.members.values()].filter(m=>!m.isBackup&&!m.isBanner);
    if(!arr.some(m=>m.foot?.placed))continue;
    for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++){
     if(!(arr[i].foot?.placed||arr[j].foot?.placed))continue;
     minClr=Math.min(minClr,Math.hypot(footX(arr[i])-footX(arr[j]),footZ(arr[i])-footZ(arr[j])));
    }
   }
  }
  chooseFoot=origChoose;planReturn=origRet;endLinks=origEnd;endPause=origPEnd;planFoot=origPlan;
  // Trim timelines to first 12 events per member
  const shortTimelines={};
  for(const [k,v] of Object.entries(timelines))shortTimelines[k]=v.slice(0,12);
  out[label]={minClr:minClr<90?+minClr.toFixed(4):null,rejects,firstBlocker,members,timelines:shortTimelines};
 }

 // 1. Owner 09:24: Wren vs 1 target (45s, normal 1x attack speed)
 runScenario('wren_1target_45s',()=>{
  enterRole('archer');const s=unit=liveRole('archer');const [A]=state.enemies;
  state.squads=[s];state.enemies=[A];Object.assign(A,{x:s.x,z:s.z+2});clearNavSpatialGrid();
  miniatureOrder({type:'attack',targetId:A.id,...enemyGroundTile(A)});
  return [s];
 },45);

 // 2. Owner 09:25: Adjacent sword + spear Warbands vs 2 targets (45s, normal 1x attack speed)
 runScenario('adjacent_melee_2targets_45s',()=>{
  enterRole('vanguard');const sw=liveRole('vanguard'),sp=liveRole('lancer');
  const [A,B]=state.enemies;state.squads=[sw,sp];state.enemies=[A,B];
  Object.assign(A,{x:sw.x+.2,z:sw.z+.7});Object.assign(B,{x:sp.x-.2,z:sp.z+.7});clearNavSpatialGrid();
  unit=sw;miniatureOrder({type:'attack',targetId:A.id,...enemyGroundTile(A)});
  unit=sp;miniatureOrder({type:'attack',targetId:B.id,...enemyGroundTile(B)});
  return [sw,sp];
 },45);

 // 3. Packed Warband shield (45s) for vanguard & lancer
 for(const role of ['vanguard','lancer']){
  runScenario('warband_shield_'+role+'_45s',()=>{
   enterRole(role);const s=unit=liveRole(role);const [A,B]=state.enemies;
   state.squads=[s];state.enemies=[A,B];
   Object.assign(A,{x:s.x-.72,z:s.z+.62});Object.assign(B,{x:s.x+.28,z:A.z+.11});
   action(s.id,{type:'formation',key:'shield'});clearNavSpatialGrid();miniatureOrder({type:'hold'});
   return [s];
  },45);
 }

 // 4. Directed long-window natural 50/50 harness (45s, attackSpeedBonus=-0.75 -> ~8s cycle)
 //    Demonstrates full double completion rate when natural idle window >= 3.0 s.
 runScenario('directed_long_window_wren_45s',()=>{
  enterRole('archer');const s=unit=liveRole('archer');const [A]=state.enemies;
  state.squads=[s];state.enemies=[A];Object.assign(A,{x:s.x,z:s.z+2});clearNavSpatialGrid();
  miniatureOrder({type:'hold'});
  return [s];
 },45,.04,true);

 runScenario('directed_long_window_bran_45s',()=>{
  enterRole('vanguard');const s=unit=liveRole('vanguard');const [A]=state.enemies;
  state.squads=[s];state.enemies=[A];Object.assign(A,{x:s.x,z:s.z+s.range-.05});
  selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75');
  clearNavSpatialGrid();miniatureOrder({type:'hold'});
  return [s];
 },45,.04,true);

 console.log(JSON.stringify(out,null,2));
})();
