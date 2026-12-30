// Count real proposals separately, outside performance samples.
(()=>{
 let plans=0,peers=0,links=0,candidates=0,tests=0;
 const initial=chooseFoot,plan=planFoot,peer=footPeer,space=footSpace;
 let maxima=[0,0,0];
 planFoot=(...a)=>{plans++;return plan(...a)};
 footPeer=(...a)=>{peers++;return peer(...a)};
 footSpace=(s,g,c,cells)=>{links=Math.max(links,c.n);return space(s,g,c,cells)};
 chooseFoot=(...a)=>{
  candidates++;peers=plans=links=0;
  const value=initial(...a);
  if(plans>2||links>3)throw Error('budget');
  tests+=peers;
  maxima=maxima.map((m,i)=>Math.max(m,[plans,peers,links][i]));
  return value;
 };
 for(const role of ['vanguard','lancer','archer']){
  boot();enterRole(role);
  const s=unit=liveRole(role),[a,b]=state.enemies;
  state.squads=[s];state.enemies=[a,b];
  Object.assign(a,{x:s.x-.72,z:s.z+(role==='archer'?2:.62)});
  Object.assign(b,{x:s.x+.28,z:a.z+.11});
  clearNavSpatialGrid();action(s.id,{type:'formation',key:'shield'});miniatureOrder({type:'hold'});
  for(let i=0;i<500;i++)tick(.04);
 }
 console.log({candidates,tests,maxima});
})();
