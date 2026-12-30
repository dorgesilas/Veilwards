// Host-only measurement hooks for P04-C06 matched and long-fight runs.
 if(mode!=='ref'){
  if(mode==='solo')passiveReason=()=>'fixed';
  tuning.chance=mode==='zero'?0:mode==='forty'?40:100;
  const choose=chooseFoot,retPlan=planReturn,finish=endLinks,pEnd=endPause,update=combatFootwork;
  combatFootwork=(u,g,t,dt,...args)=>{
   const prior=[...g.members.values()].map(m=>[m,m.foot?.pending]);
   update(u,g,t,dt,...args);
   for(const [m,q] of prior){
    if(!q||m.foot.pending||q.closed||!m.foot.fired)continue;
    const rec=m.bow?q.live:q.target;
    if(guardObservable(rec)&&m.choice!=='order'&&m.choice!=='invalid')log.push(['complete',m.slot,m.foot.sequence,!!m.captain]);
   }
  };
  chooseFoot=(u,g,m,f,e,c,t)=>{
   const result=choose(u,g,m,f,e,c,t),a=f.chain;
   log.push(['roll',m.slot,f.sequence,result,result==='miss'?null:f.direction,result==='miss'?null:f.length,
    result==='start'?a.links.slice(0,a.n).map(l=>[l.m.slot,l.d,l.m.foot.phase]):[],g.chains.length,
    result==='miss'?null:!!f.double,result==='start'?!!f.shortened:false,result==='miss'?null:f.pauseDur]);
   return result;
  };
  planReturn=(u,g,m,f,t,grid)=>{
   const res=retPlan(u,g,m,f,t,grid);
   log.push(['return_plan',m.slot,f.sequence,res,res==='start'?f.stepDist:0,f.pauseDuration||0]);
   return res;
  };
  endLinks=(c,t,why,carry=0)=>{
   const init=c.links[0]?.m;
   const stage=c.stage;
   const rows=c.links.slice(0,c.n).map(a=>[a.m.slot,a.m.foot.covered,
    a.m.foot.hasBase?Math.hypot(a.m.foot.x-a.m.foot.baseX,a.m.foot.z-a.m.foot.baseZ):0]);
   const born=c.born,fast=c.fast;
   finish(c,t,why,carry);
   log.push(['end',init?.slot,stage,why,t-born,rows,!!init?.foot?.paused,fast]);
  };
  endPause=(f,t,why)=>{
   const pe=f.pauseElapsed||0,pd=f.pauseDuration||0;
   pEnd(f,t,why);
   log.push(['pause_end',f.owner?([...individualVisuals.get(f.owner.id).members.values()].find(m=>m.foot===f)?.slot):null,why,pe,pd]);
  };
 }else{
  // C05 reference build hooks
  const choose=chooseFoot,finish=endLinks,update=combatFootwork;
  combatFootwork=(u,g,t,dt,...args)=>{
   const prior=[...g.members.values()].map(m=>[m,m.foot?.pending]);
   update(u,g,t,dt,...args);
   for(const [m,q] of prior){
    if(!q||m.foot.pending||q.closed||!m.foot.fired)continue;
    const rec=m.bow?q.live:q.target;
    if(guardObservable(rec)&&m.choice!=='order'&&m.choice!=='invalid')log.push(['complete',m.slot,m.foot.sequence,!!m.captain]);
   }
  };
  chooseFoot=(u,g,m,f,e,c,t)=>{
   const result=choose(u,g,m,f,e,c,t),a=f.chain;
   log.push(['roll',m.slot,f.sequence,result,result==='miss'?null:f.direction,result==='miss'?null:f.length,
    result==='start'?a.links.slice(0,a.n).map(l=>[l.m.slot,l.d,l.m.foot.phase]):[],g.chains.length]);
   return result;
  };
  endLinks=(c,t,why)=>{
   log.push(['end',c.links[0].m.slot,'out',why,t-c.born,c.links.slice(0,c.n).map(a=>[a.m.slot,a.m.foot.covered,0]),false,c.fast]);
   finish(c,t,why);
  };
 }
