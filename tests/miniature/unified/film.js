const frame5=softwareView(),tag=process.argv[2];
function take(name,x,z,span,yaw=.1){
 Object.assign(cameraRig,{x:x-MAP_CENTER.x,z:z-(H-1)/2,span,yaw});resize();
 fs.writeFileSync('dist/'+tag+name+'.rgb',frame5().rgb);
}
for(const role of ['archer','healer']){
 boot();enterRole(role);unit=liveRole(role);
 const s=unit,a=role==='healer'?liveRole('vanguard'):state.enemies[0];
 a.x=s.x;a.z=s.z+s.range-.01;
 clearNavSpatialGrid();tick(0);
 for(let i=0;i<58;i++){
  if(i===1){if(role==='healer')woundRole('vanguard');else attackDummy(a)}
  tick(.04);tick(.04);
  take(role+i,s.x,s.z+1.2,16.6);
 }
}
boot();enterRole('healer');unit=liveRole('healer');
liveRole("vanguard").x=6.35;clearNavSpatialGrid();
for(let i=0;i<22;i++){
 if(i===3)woundRole('vanguard');
 tick(.04);
 if([1,8,18].includes(i))take('hand'+i,8,5,1.55,-2.55);
 if(i===8)take('rts',8,5,16.6,-2.55);
}
