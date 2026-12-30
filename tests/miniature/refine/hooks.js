 if(mode!=='ref'){
  if(mode==='solo')passiveReason=()=> 'fixed';
  tuning.chance=mode==='zero'?0:mode==='forty'?40:100;
  const choose=chooseFoot,finish=endLinks,update=combatFootwork;
  combatFootwork=(u,g,t,dt,...args)=>{
   const prior=[...g.members.values()].map(m=>[m,m.foot?.pending]);
   update(u,g,t,dt,...args);
   for(const [m,q] of prior){
    if(!q||m.foot.pending||q.closed||!m.foot.fired)continue;
    const rec=m.bow?q.live:q.target;
    if(guardObservable(rec)&&m.choice!=='order'&&m.choice!=='invalid')log.push(['complete',m.slot,m.foot.sequence]);
   }
  };
  chooseFoot=(u,g,m,f,e,c,t)=>{
   const result=choose(u,g,m,f,e,c,t),a=f.chain;
   log.push(['roll',m.slot,f.sequence,result,result==='miss'?null:f.direction,result==='miss'?null:f.length,
    result==='start'?a.links.slice(0,a.n).map(l=>[l.m.slot,l.d,l.m.foot.phase]):[],g.chains.length]);
   return result;
  };
  endLinks=(c,t,why)=>{
   log.push(['end',c.links[0].m.slot,why,t-c.born,c.links.slice(0,c.n).map(a=>[a.m.slot,a.m.foot.covered])]);
   finish(c,t,why);
  };
 }else{
  const choose=chooseFoot,walk=walkCombatAnchor,update=combatFootwork;
  combatFootwork=(u,g,t,dt,...args)=>{
   const prior=[...g.members.values()].map(m=>[m,m.foot?.pending]);
   update(u,g,t,dt,...args);
   for(const [m,q] of prior){
    if(!q||m.foot.pending||q.closed||!m.foot.fired)continue;
    if(guardObservable(m.bow?q.live:q.target)&&m.choice!=='order'&&m.choice!=='invalid')log.push(['complete',m.slot,m.foot.sequence]);
   }
  };
  chooseFoot=(u,g,m,f,e,c)=>{
   const result=choose(u,g,m,f,e,c);
   if(result==='start'){f.born=state.time;f.orig=[f.x,f.z]}
   log.push(['roll',m.slot,f.sequence,result,result==='miss'?null:f.direction,result==='miss'?null:f.length,
    result==='start'?[[m.slot,f.length,'free']]:[],0]);
   return result;
  };
  walkCombatAnchor=(u,g,m,f,dt,dx,dz,prep,...args)=>{
   const active=f.active;
   walk(u,g,m,f,dt,dx,dz,prep,...args);
   if(active&&!f.active){
    const left=Math.hypot(f.tx-u.x-f.x,f.tz-u.z-f.z);
    log.push(['end',m.slot,prep?'plant':left<.00002?'finish':'blocked',state.time-f.born,[[m.slot,f.length-left]]]);
   }
  };
 }
