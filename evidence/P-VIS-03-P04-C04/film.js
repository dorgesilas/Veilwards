(()=>{
 const tag=process.argv[2],mixed=tag.startsWith('mixed'),view=softwareView(.4);
 const fd=fs.openSync('dist/'+tag+'-film7.rgb','w');
 const project=new THREE.Vector3();
 if(!mixed&&typeof footKey==='function'){
  const initial=footKey;
  footKey=(...a)=>directed?forced:initial(...a);
 }
 let directed=false,forced=0;
 for(const name of mixed?['regiment']:['field','bow','double','guard','march','plant']){
  const role=name==='double'?'lancer':name==='bow'?'archer':'vanguard';
  boot();enterRole(role);
  const s=unit=liveRole(role),[a,b,c]=state.enemies;
  directed=name==='march'||name==='plant';
  if(directed&&typeof footKey==='function'){
   for(forced=0;;forced++){
    const h=footHash(forced^0x9e3779b1);
    if(h/2**32<.4&&footHash(h^9137)/2**32<.25&&footHash(h^7351)/2**32>.92)break;
   }
  }
  if(typeof reviewVisible!=='undefined'){reviewVisible=false;refreshReview()}
  if(name==='field'){
   const army=['archer','vanguard','lancer'].map(liveRole);
   state.squads=army;state.enemies=[a,b,c];
   army.forEach((u,j)=>Object.assign(state.enemies[j],{x:u.x-.72,z:u.z+(j?.62:2)}));
  }else{
   state.squads=[s];state.enemies=[a,b];
   Object.assign(a,{x:s.x-(directed?0:.72),z:s.z+(directed?.82:name==='bow'?2:.62)});
   Object.assign(b,{x:s.x+(directed?-1:.76),z:directed?s.z+.98:a.z});
   if(directed){selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75')}
   if(name==='plant')setTrainingAttackSpeed(s,2/.55-1);
  }
  clearNavSpatialGrid();miniatureOrder({type:'hold'});
  const slot=name==='bow'?1:name==='guard'?3:4;
  const dt=directed?.025:.04;
  for(let j=0;j<(directed?80:name==='guard'?80:150);j++){
   if(j===19&&directed){
    const ok=name==='plant'?miniatureOrder({type:'attack',targetId:a.id,...enemyGroundTile(a)}):marchTo(11);
    if(!ok)throw Error('order');
   }
   tick(dt);drawFlights(1);
   const p=miniatureHistory.get(s.id*8+slot);
   const m=individualVisuals.get(s.id).members.get(slot),f=m.foot;
   Object.assign(cameraRig,{x:s.x-MAP_CENTER.x,z:s.z-(H-1)/2+.18,span:name==='field'?16.6:directed?1.95:2.5,yaw:0});resize();
   const rgb=view().rgb;
   project.set(p.x,p.ground+.005,p.z).project(camera);
   const x=Math.round(160*(1+project.x)),y=Math.round(120*(1-project.y));
   if(name!=='field'){
    for(let k=-6;k<=6;k++){
     const idx=3*((y+6-Math.abs(k)/2|0)*320+x+k);
     rgb[idx]=255;rgb[idx+1]=230;rgb[idx+2]=100;
    }
   }
   fs.writeSync(fd,rgb);
   console.log(JSON.stringify([name,j,state.time,slot,x,y,p.faceReason,p.faceId,!!f?.active,!!f?.placed,!!f?.fast,f?.direction,p.pull,p.load,p.extend]));
  }
 }
})();
