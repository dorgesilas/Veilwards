for(const k of ['vanguard','lancer'])for(const batch of [miniKits[k].body,miniKits[k].weapon])
 batch.instanceMatrix=new THREE.InstancedBufferAttribute(new Float32Array(200*16),16);
// Check external-group immutability across each entire viewer update.
// The other group is still free to move on its own turn.
(()=>{
 const old=combatFootwork,check=footPeer;
 let army,updates=0,foreign=0,blockedBy=0,steps=0,chains=0;
 function capture(u){
  const g=individualVisuals.get(u.id);
  return JSON.stringify(g&&[...g.members.values()].map(m=>{
   const f=m.foot,p=miniatureHistory.get(u.id*8+m.slot);
   return [m.off,m.anchorX,m.anchorZ,m.goalX,m.goalZ,m.heading,m.gesture,m.localMoving,
    f?.x,f?.z,f?.tx,f?.tz,f?.active,f?.placed,f?.until,f?.sequence,f?.covered,
    p?.gx,p?.gz,p?.yaw,p?.stride,p?.swing];
  }));
 }
 footPeer=(s,a,c,other,p)=>{
  const reason=check(s,a,c,other,p);
  if(other!==s){foreign++;blockedBy+=!!reason}
  return reason;
 };
 combatFootwork=(s,g,t,...args)=>{
  const u=army.find(x=>x!==s);
  const before=capture(u);
  old(s,g,t,...args);
  if(before!==capture(u))throw Error('foreign write');
  updates++;
  for(const c of g.chains||[]){
   for(let i=0;i<c.n;i++)if(![...g.members.values()].includes(c.links[i].m))throw Error('cross membership');
   if(c.born===t){steps++;chains+=c.n>1}
  }
 };
 for(const role of ['vanguard','lancer']){
  boot();enterRole('vanguard');
  const a=unit=liveRole('vanguard'),b=role==='vanguard'?structuredClone(a):liveRole(role);
  if(role==='vanguard')b.id=35;
  Object.assign(b,{x:a.x+1.12,z:a.z});
  state.squads=army=[a,b];state.enemies=state.enemies.slice(0,2);
  for(let i=0;i<2;i++){
   Object.assign(state.enemies[i],{x:army[i].x+(i?.18:-.18),z:army[i].z+1.04});
   action(army[i].id,{type:'hold'});
  }
  clearNavSpatialGrid();
  updates=foreign=blockedBy=steps=chains=0;
  for(let i=0;i<400;i++)tick(.04);
  console.log(JSON.stringify({role,updates,foreign,blockedBy,steps,chains,paths,seed}));
  if(!foreign||!steps||updates<800)throw Error('empty fixture');
 }
})();
