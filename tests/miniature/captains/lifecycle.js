(()=>{
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 for(const role of Object.keys(lanes)){
  boot(true);enterRole(role);unit=liveRole(role);
  const s=unit,heights8=new Set();
  tick(0);marchTo(11);
  let ledges=0,bowEdges=0,sole=0,gap=0,step=0,prev,bootGap=0;
  for(let i=0;i<240;i++){
   if(i===120)marchTo(2);
   tick(.04);
   const p=miniatureHistory.get(s.id*8+4);
   heights8.add(p.ground);
   if(prev)step=Math.max(step,Math.hypot(p.x-prev.x,p.z-prev.z));
   prev={x:p.x,z:p.z};
   for(let j=0;j<2;j++){
    const a=new THREE.Matrix4();miniBoots.getMatrixAt(s.id*10+8+j,a);
    const v=new THREE.Vector3(0,-.057,0).applyMatrix4(a);
    const d=v.y-.004-1.30*(j?p.rightLift:p.leftLift);
    sole=Math.max(sole,Math.abs(d-p.ground));
    if(Math.abs(d-terrain(v.x+MAP_CENTER.x,v.z+(H-1)/2))>.001)ledges++;
    bootGap=Math.max(bootGap,Math.abs(d-terrain(v.x+MAP_CENTER.x,v.z+(H-1)/2)));
   }
   if(role==='archer'){
    const mat=new THREE.Matrix4();bowWood.getMatrixAt(bowWood.count-3,mat);
    const v=new THREE.Vector3(0,.5,0).applyMatrix4(mat);
    if(terrain(v.x+MAP_CENTER.x,v.z+(H-1)/2)>v.y)bowEdges++;
    gap=Math.max(gap,terrain(v.x+MAP_CENTER.x,v.z+(H-1)/2)-v.y);
   }
  }
  console.log(JSON.stringify({role,sole,step,bootGap,ledges,bowEdges,lowerLimbPenetration:gap,levels:[...heights8]}));
  if(articulated)check(!bowEdges,'ridge bow tip');
  check(sole<1e-6,'station ground');
  selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('lethal');tick(.04);
  check(!individualVisuals.has(s.id)&&!miniatureHistory.has(s.id*8+4),'dispose');
  controls[9].click();tick(.04);
  check(liveRole(role)!==s&&miniShadow.count===20,'fresh');
 }
 for(const role of ['lancer','vanguard']){
  boot();enterRole(role);unit=liveRole(role);
  const a=state.enemies[0],b=state.enemies[1],s=unit;
  Object.assign(a,{x:s.x,z:s.z+1});Object.assign(b,{x:s.x+1,z:s.z});
  clearNavSpatialGrid();
  attackDummy(a);miniatureOrder({type:'hold'});
  check(!captainBeats.has(s),'pre-tick cancellation');
  tick(.04);const beat=captainBeats.get(s);
  const next=beat.target===a?b:a;
  attackDummy(next);tick(.04);
  check(beat.closed,'switch');
  for(let j=0;j<52;j++)tick(.04);
  const actual=captainBeats.get(s);
  check(actual.target===next&&actual.second,'new primary');
  miniatureOrder({type:'hold'});tick(.04);
  check(actual.closed,'hold');
  console.log(JSON.stringify({role,from:beat.target.id,to:actual.target.id,second:actual.variant,hold:true}));
 }
})();
