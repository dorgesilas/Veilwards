(()=>{
 const tag=process.argv[2],fd=fs.openSync('dist/'+tag+'-pose.rgb','w'),view=softwareView(.5);
 let elevation;const old=render,squad=drawSquad;
 let framing,solo;
 const put=submitMiniature;submitMiniature=(s,i,m,...rest)=>{put(s,i,m,...rest);if(i===4&&s===unit)elevation=[m.raise,m.cue?.start]};
 render=()=>{
  old();ink.length=0;if(!framing)return;
  const [x,z,angle]=framing;
  camera.position.set(x+10*Math.sin(angle),3.7,z+10*Math.cos(angle));
  camera.lookAt(x,.36,z);camera.updateMatrixWorld();
 };
 drawEnemy=()=>{};
 drawSquad=(s,t)=>{if(!solo||s===unit)squad(s,t)};
 function shot(p,angle,key,span=1.08){
  framing=[p.x,p.z,angle];cameraRig.span=span;resize();
  if(key)fs.writeFileSync('dist/'+tag+'-'+key+'.rgb',view().rgb);
  else fs.writeSync(fd,view().rgb);
 }
 for(const role of ['vanguard','archer','healer','lancer']){
  const heal=role==='healer';
  boot();enterRole(role);const s=unit=liveRole(role);
  const e=heal?liveRole('vanguard'):state.enemies[0];
  state.squads=heal?[s,e]:[s];state.enemies=[];clearNavSpatialGrid();
  reviewVisible=false;refreshReview();solo=true;
  selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75');
  miniatureOrder({type:'hold'});tick(0);
  for(let i=0;i<148;i++){
   if(i===5){
    Object.assign(e,{x:s.x,z:s.z+(role==='archer'?2:1.2)});
    if(heal)woundRole('vanguard','50');else state.enemies=[e];
    clearNavSpatialGrid();
   }
   if(i===109)marchTo(2);
   if(i===133)miniatureOrder({type:'hold'});
   tick(.04);
   const p=miniatureHistory.get(s.id*8+4);
   shot(p,-.65);
   const keys=heal?[2,7,10,14,16,21,110,128]:role==='archer'?[2,11,15,17,19,22,110,128]:[2,7,11,12,14,18,110,128];
   if(keys.includes(i)){
    for(const [j,a] of [0,-Math.PI/2,-.75,Math.PI/2].entries())shot(p,p.yaw+a,role+'-'+keys.indexOf(i)+'-'+j);
    framing=null; Object.assign(cameraRig,{span:17,x:p.x,z:p.z,yaw:0});resize(); fs.writeFileSync("dist/"+tag+"-"+role+"-"+keys.indexOf(i)+"-4.rgb",view().rgb);
   }
   console.log(JSON.stringify([role,i,p.yaw,p.load,p.extend,p.pull,p.gait,p.stance,captainBeats.get(s)?.variant,elevation]));
  }
 }
})();
