// Render normal-speed 1x software Three frames comparing delivered P04-C06 vs P04-C06-A01
// across full-strength Warbands under ordinary combat conditions (no slowed attacks or forced keys).
(()=>{
 const tag=process.argv[2];
 const view=softwareView(.4);
 const fd=fs.openSync('dist/'+tag+'-filmA01.rgb','w');

 const scenes=[
  'vanguard_shield',
  'lancer_shield',
  'adjacent_melee',
  'vanguard_balanced',
  'lancer_spear',
  'archer_control',
 ];

 for(const name of scenes){
  const role=name.startsWith('lancer')?'lancer':name.startsWith('archer')?'archer':'vanguard';
  boot();enterRole(role);
  const s=unit=liveRole(role),[a,b]=state.enemies;
  if(typeof reviewVisible!=='undefined'){reviewVisible=false;refreshReview();}

  let units=[s];
  if(name==='vanguard_shield'||name==='lancer_shield'){
   state.squads=[s];state.enemies=[a,b];
   Object.assign(a,{x:s.x-.72,z:s.z+.62});Object.assign(b,{x:s.x+.28,z:a.z+.11});
   action(s.id,{type:'formation',key:'shield'});
   clearNavSpatialGrid();miniatureOrder({type:'hold'});
  }else if(name==='adjacent_melee'){
   const sw=liveRole('vanguard'),sp=liveRole('lancer');
   state.squads=[sw,sp];state.enemies=[a,b];units=[sw,sp];
   Object.assign(a,{x:sw.x+.2,z:sw.z+.7});Object.assign(b,{x:sp.x-.2,z:sp.z+.7});
   clearNavSpatialGrid();
   unit=sw;miniatureOrder({type:'attack',targetId:a.id,...enemyGroundTile(a)});
   unit=sp;miniatureOrder({type:'attack',targetId:b.id,...enemyGroundTile(b)});
  }else if(name==='vanguard_balanced'){
   tick(0);attackLane();
  }else if(name==='lancer_spear'){
   controls[26].click();tick(0);cycleTargets();attackLane();
  }else if(name==='archer_control'){
   state.squads=[s];state.enemies=[a];
   Object.assign(a,{x:s.x,z:s.z+2});
   clearNavSpatialGrid();miniatureOrder({type:'attack',targetId:a.id,...enemyGroundTile(a)});
  }

  // Advance 2.0s warm-in so melee Warbands are already actively engaged in ordinary combat
  const warmSteps=name==='vanguard_balanced'||name==='lancer_spear'?90:50;
  for(let w=0;w<warmSteps;w++){
   for(const u of units)u.hp=u.maxHp;
   for(const e of state.enemies)e.hp=e.maxHp;
   tick(.04);
  }

  const totalFrames=150; // 6.0s @ 25 fps normal speed
  for(let j=0;j<totalFrames;j++){
   for(const u of units)u.hp=u.maxHp;
   for(const e of state.enemies)e.hp=e.maxHp;
   tick(.04);drawFlights(1);

   let cx=s.x-MAP_CENTER.x,cz=s.z-(H-1)/2+.18,span=2.35;
   if(name==='adjacent_melee'){
    cx=(units[0].x+units[1].x)/2-MAP_CENTER.x;
    cz=(units[0].z+units[1].z)/2-(H-1)/2+.22;
    span=3.9;
   }
   Object.assign(cameraRig,{x:cx,z:cz,span,yaw:0});resize();
   const rgb=view().rgb;
   fs.writeSync(fd,rgb);

   let activeSlots=[],pausedSlots=[];
   for(const u of units){
    const g=individualVisuals.get(u.id);
    if(!g)continue;
    for(const m of g.members.values()){
     if(m.foot?.active)activeSlots.push(`${u.type[0]}${m.slot}`);
     else if(m.foot?.paused)pausedSlots.push(`${u.type[0]}${m.slot}`);
    }
   }
   console.log(JSON.stringify([name,j,+state.time.toFixed(2),activeSlots,pausedSlots]));
  }
 }
})();
