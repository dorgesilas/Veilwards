// Sample genuine Training gameplay at 1x. Frames are scene submissions
// rendered through raster.js at twice the final linear resolution.
const shoot=softwareView(2);
function save(name){
 const {rgb}=shoot();
 fs.writeFileSync('dist/'+name+'.rgb',rgb);
}
function aim(x,z,span,yaw=0){
 Object.assign(cameraRig,{x:x-MAP_CENTER.x,z:z-(H-1)/2,span,yaw});resize();
}
boot();
if(process.env.FILM==='onset'){
 state.enemies=[];unit.x=7;state.squads=[unit];clearNavSpatialGrid();tick(0);
 aim(7.8,5,3.7);
 for(let i=0;i<60;i++){
  if(i===4)miniatureOrder({type:'move',x:12,z:5});
  if(i===29)miniatureOrder({type:'move',x:3,z:5});
  tick(.04);tick(.04);save(process.argv[2]+i);
 }
}else{
 enterRole('healer');unit=liveRole('healer');tick(0);
 aim(8,5,2);save('close');
 replaceViewerSelection([],null);aim(8,5,16.6,.15);save('rts');chooseRole('healer');
 const marks=[];
 for(let i=0;i<175;i++){
  if(i===6)controls[17].click();
  if(i===23)controls[18].click();
  if(i===49){controls[19].click();controls[17].click()}
  if(i===60)controls[23].click();
  if(i===63)miniatureOrder({type:'move',x:8,z:8});
  if(i===107)miniatureOrder({type:'move',x:8,z:5});
  if(i===150)controls[22].click();
  tick(.04);tick(.04);
  aim(8,unit.z, i<47?4.1:i<147?6:2.9,.12);
  save('mira'+i);
  if(i===9)save('cast');
  marks.push([i,state.time,unit.x,unit.z,unit.soldiers,activeLines.length,miraStats.cues]);
 }
 console.log(JSON.stringify([state.combatLedger.events.filter(e=>e.event==='heal'),marks]));
}
