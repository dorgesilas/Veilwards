// Simultaneous side and tactical/front cameras. Stage only the target
// positions. No substituted swings, cast curves or manufactured strikes.
(()=>{
 const raster=softwareView(),csv=[],side=fs.openSync('dist/side8.raw','w'),front=fs.openSync('dist/front8.raw','w');
 for(const role of Object.keys(lanes)){
  boot();enterRole(role);unit=liveRole(role);
  const s=unit,heal=role==='healer',bow=role==='archer',melee=!heal&&!bow;
  const e=heal?liveRole('vanguard'):state.enemies[0];
  state.enemies=heal?[]:[e];
  if(melee)controls[26].click();
  miniatureOrder({type:'hold'});tick(0);
  for(let i=0;i<175;i++){
   if(i===10){
    if(heal){woundRole('vanguard','50')}
    else{Object.assign(e,{x:s.x,z:s.z+(bow?2.6:s.range-.01)});clearNavSpatialGrid()}
   }
   if(heal&&i===45){controls[23].click()}
   if(heal&&i===82){woundRole('lancer','50');marchTo(6)}
   if(bow&&i===63)marchTo(2);
   if(bow&&i===91)marchTo(6);
   if(bow&&i===121)miniatureOrder({type:'hold'});
   tick(.04);
   const p=miniatureHistory.get(s.id*8+4),g=individualVisuals.get(s.id);
   const m=g.captain||g.members.get(4),b=captainBeats.get(s);
   const label=heal?(m.cue?'Cast   /   '+m.cue.action:s.route.length?'Move':'Watch'):
    bow?(m.bow.emit||p.pull===1?'Release':m.bow.pending?'Draw':s.route.length?'March and pivot':m.bow.raise?'Ready':'Carry'):
    b&&state.time-b.at<.68?({chop:'Downward chop',drive:'Straight drive',double:'Double jab',heavy:'Heavy stab'})[b.variant]+'   /   '+b.id:'Guard';
   csv.push([role,i,state.time,label,p.open,p.extend,p.pull,m.cue?.start,b?.at,b?.closed]);
   const tactical=i<40||i>=138;
   Object.assign(cameraRig,{x:p.x,z:p.z+.1,span:2.15,yaw:-1.49});resize();
   fs.writeSync(side,raster().rgb);
   Object.assign(cameraRig,{x:tactical?-.5:p.x,z:tactical?-.6:p.z,span:tactical?16.6:2.15,yaw:tactical?.15:.32});resize();
   fs.writeSync(front,raster().rgb);
  }
  console.log('Captured',role);
 }
 fs.writeFileSync('dist/film8.json',JSON.stringify(csv));
})();
