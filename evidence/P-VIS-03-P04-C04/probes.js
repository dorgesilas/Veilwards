// Additional independent cosmetic keys on a fixed empty flank and two
// constructed claim conflicts. No replacement of gameplay randomness.
(()=>{
 const require=(v,x)=>{if(!v)throw Error(x)};
 for(const role of ['vanguard','lancer','archer']){
  boot();enterRole(role);const s=unit=liveRole(role),e=state.enemies[0];state.squads=[s];state.enemies=[e];
  Object.assign(e,{x:s.x,z:s.z+(role==='archer'?2:1.1)});clearNavSpatialGrid();
  selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75');miniatureOrder({type:'hold'});tick(.04);
  const g=individualVisuals.get(s.id),m=g.members.get(4),grid=occupationNeighborGrid(),cells=()=>grid;
  const saved=seed,stats={role,total:4096,success:0,min:1,max:0,directions:[0,0,0,0],results:{}};
  for(let life=1;life<=stats.total;life++){
   const f={x:m.off.x,z:m.off.z,sequence:1,key:footKey(s,m,life)};
   const reason=chooseFoot(s,g,m,f,e,cells);
   stats.results[reason]=(stats.results[reason]||0)+1;
   if(reason==='miss')continue;
   stats.success++;stats.directions[f.direction]++;
   stats.min=Math.min(stats.min,f.length);stats.max=Math.max(stats.max,f.length);
   require(f.length>=.25&&f.length<=.40,'distance');
  }
  require(seed===saved&&stats.success>1460&&stats.success<1820,'rate/RNG');
  require(stats.directions.slice(0,m.bow?3:4).every(Boolean)&&(!m.bow||!stats.directions[3]),'direction');
  // Repeated lateral requests in the local frame. Keep the original root.
  const f={x:m.off.x,z:m.off.z,sequence:0};stats.series=[];
  for(let k=1;k<=15;k++){
   f.sequence=k;
   for(let j=0;;j++){
    f.key=footKey(s,m,j);
    const key=footHash(f.key^Math.imul(k,0x9e3779b1));
    if(key/2**32<.4&&footHash(key^9137)/2**32<.25)break;
   }
   const r=chooseFoot(s,g,m,f,e,cells);
   while(f.active)walkCombatAnchor(s,g,m,f,.025,0,0,false,false,cells);
   require(stationSector(s,e,f.x,f.z),'sector');
   stats.series.push([r,f.x,f.z]);
  }
  require(stats.series.some(a=>a[0]==='start')&&stats.series.some(a=>a[0]==='sector'),'drift');
  const rival={slot:0,off:{x:.76,z:0},foot:{placed:true,active:true,x:.76,z:0,tx:s.x+.39,tz:s.z}};
  g.members.set(0,rival);
  stats.firstConflict=footSpace(s,g,m,{x:0,z:0,enemy:e},.39,0,grid);
  require(stats.firstConflict===(m.bow?"reserved":"lunge"),"first conflict");
  rival.off.x=rival.foot.x=.83;rival.foot.tx=s.x+.44;
  stats.competition=footSpace(s,g,m,{x:0,z:0,enemy:e},.39,0,grid);
  require(stats.competition==='reserved','competition');
  g.members.delete(0);console.log(JSON.stringify(stats));
 }
 boot();enterRole('healer');unit=liveRole('healer');woundRole('vanguard','50');
 for(let i=0;i<100;i++)tick(.04);
 const g=individualVisuals.get(unit.id);
 require(![...g.members.values()].some(m=>m.foot)&&!state.enemies.some(m=>m.foot),'excluded');
 console.log(JSON.stringify({support:g.members.size,enemies:state.enemies.length,steps:0}));
 boot();enterRole('vanguard');unit=liveRole('vanguard');const [a]=state.enemies;
 Object.assign(a,{x:7,z:6});state.enemies=[a];clearNavSpatialGrid();tick(.04);
 const group=individualVisuals.get(unit.id),old=new Map(group.members);
 selectTrainingDamageTarget('ally',unit.id);applyTrainingDamage('75');tick(.04);
 require(group.members.size===1,'remove');
 recoverAllyHP(unit,unit.maxHp);tick(.04);
 require(group.members.size===5,'regrow');
 for(const m of group.members.values())if(!m.captain)require(m!==old.get(m.slot)&&!m.foot?.placed,'reuse');
 unit.alive=false;tick(.04);require(!individualVisuals.has(unit.id),'death');
 console.log(JSON.stringify({removed:4,replacements:4,death:'cleared'}));
})();
