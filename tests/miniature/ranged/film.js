// Identical clocks, controlled target placement, real orders and combat.
const frame4=softwareView(),tag4=process.argv[2];
function take4(name,x,z,span,yaw=0){
 Object.assign(cameraRig,{x:x-MAP_CENTER.x,z:z-(H-1)/2,span,yaw});resize();
 fs.writeFileSync('dist/'+tag4+name+'.rgb',frame4().rgb);
}
boot();enterRole('healer');unit=liveRole('healer');tick(0);
take4('close',8,5,1.95,.13);take4('rts',8,5,16.6,.13);
if(!process.env.STILL){
for(const role of ['archer','healer','vanguard','arrival']){
 boot();
 if(role==='healer'||role==='arrival')enterRole('healer');
 chooseRole(role==='arrival'?'healer':role);unit=liveRole(role==='arrival'?'healer':role);
 const s=unit,arrival=role==='arrival'||role==='vanguard';
 const a=role==='healer'?liveRole('vanguard'):state.enemies[0];
 if(arrival){state.squads=[s];state.enemies=[];s.x=7;s.z=5}
 else{a.x=s.x;a.z=s.z+s.range-.01}
 clearNavSpatialGrid();tick(0);
 const trace=[];
 for(let i=0;i<(arrival?112:45);i++){
  if(i===1){
   if(arrival)miniatureOrder({type:'move',x:7,z:8});
   else if(role==='healer')woundRole('vanguard');else attackDummy(a);
  }
  if(arrival&&i===60)miniatureOrder({type:'move',x:7,z:4});
  if(arrival&&i===77)miniatureOrder({type:'hold'});
  if(arrival&&i===84)miniatureOrder({type:'move',x:7,z:6});
  if(role==='healer'&&i===27)miniatureOrder({type:'move',x:8,z:7});
  for(let j=0;j<2;j++){
   tick(.04);
   const g=individualVisuals.get(s.id),row=[state.time,s.x,s.z,s.moveVelocity,s.route.length,!!g.arrival?.anchored];
   for(const m of [g.members.get(0),g.captain].filter(Boolean)){
    const p=miniatureHistory.get(s.id*8+m.slot),mat=new THREE.Matrix4();
    miniBoots.getMatrixAt((state.squads.indexOf(s)*5+m.slot)*2,mat);
    row.push(p.x,p.z,mat.elements[12],mat.elements[14],p.gait);
   }
   trace.push(row);
  }
  take4(role+i,s.x,arrival?6.5:s.z+.55,arrival?16.6:3.6,.1);
 }
 fs.writeFileSync('dist/'+tag4+role+'.json',JSON.stringify(trace));
}
}
