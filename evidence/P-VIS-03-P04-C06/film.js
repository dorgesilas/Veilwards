// Render normal-speed C05 vs C06 software Three frames for side-by-side MP4 clips.
// Covers: RTS field, Wren vs 1 target (bow), crowded spear regiment yielding (melee),
// Kael planted double jab, interrupted step (directed), CF-34 full double close-up
// (directed long window), occupied-origin blocked return (directed), and packed Warband shield.
(()=>{
 const tag=process.argv[2],mixed=tag.startsWith('mixed'),isC06=tag==='P04-C06'||tag==='mixed9';
 const view=softwareView(.4);
 const fd=fs.openSync('dist/'+tag+'-film9.rgb','w');
 const project=new THREE.Vector3();

 let directedKey=null;
 if(!mixed&&typeof footKey==='function'){
  const initial=footKey;
  footKey=(...a)=>directedKey!==null?directedKey:initial(...a);
 }

 // Find a deterministic key that selects a double on C06 and a lateral move on C05
 let dblKey=0,latKey=0;
 if(typeof footHash==='function'){
  for(let k=0;;k++){
   const h=footHash(k^Math.imul(1,0x9e3779b1));
   if(!dblKey&&h/2**32<.4&&footHash(h^4129)/2**32<.5&&footHash(h^9137)/2**32<.35&&footHash(h^7351)/2**32>.75)dblKey=k;
   if(!latKey&&h/2**32<.4&&footHash(h^9137)/2**32<.25&&footHash(h^7351)/2**32>.92)latKey=k;
   if(dblKey&&latKey)break;
  }
 }

 const scenes=mixed?['regiment']:['field','bow','double_jab','interrupt','cf34_double','blocked_return','crowded_shield'];
 for(const name of scenes){
  const role=mixed||name==='double_jab'?'lancer':name==='bow'?'archer':'vanguard';
  boot();enterRole(role);
  const s=unit=liveRole(role),[a,b,c]=state.enemies;
  directedKey=name==='interrupt'?latKey:(name==='cf34_double'||name==='blocked_return')?dblKey:null;
  if(typeof reviewVisible!=='undefined'){reviewVisible=false;refreshReview();}

  if(name==='field'){
   const army=['archer','vanguard','lancer'].map(liveRole);
   state.squads=army;state.enemies=[a,b,c];
   army.forEach((u,j)=>Object.assign(state.enemies[j],{x:u.x-.72,z:u.z+(j?.62:2)}));
  }else if(name==='bow'){
   // Owner 09:24: Wren vs 1 target
   state.squads=[s];state.enemies=[a];
   Object.assign(a,{x:s.x,z:s.z+2});
  }else if(name==='crowded_shield'){
   state.squads=[s];state.enemies=[a,b];
   Object.assign(a,{x:s.x-.72,z:s.z+.62});Object.assign(b,{x:s.x+.28,z:a.z+.11});
   action(s.id,{type:'formation',key:'shield'});
  }else if(name==='interrupt'){
   state.squads=[s];state.enemies=[a,b];
   Object.assign(a,{x:s.x,z:s.z+.82});Object.assign(b,{x:s.x-1,z:s.z+.98});
   selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75');
   setTrainingAttackSpeed(s,2/.55-1);
  }else if(name==='cf34_double'){
   // Directed long-window close-up of Bran (slot 4) doing full double (out + pause + return)
   state.squads=[s];state.enemies=[a];
   Object.assign(a,{x:s.x,z:s.z+s.range-.05});
   selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75');
   setTrainingAttackSpeed(s,-.75);
  }else if(name==='blocked_return'){
   // Directed scene: Bran + follower; during Bran's planted pause, follower occupies Bran's origin
   state.squads=[s];state.enemies=[a];
   Object.assign(a,{x:s.x,z:s.z+s.range-.05});
   selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('50');
   setTrainingAttackSpeed(s,-.75);
  }else{
   // double_jab or regiment
   state.squads=[s];state.enemies=[a,b];
   Object.assign(a,{x:s.x-.72,z:s.z+.62});Object.assign(b,{x:s.x+(mixed?.28:.76),z:a.z+(mixed?.11:0)});
   if(mixed)action(s.id,{type:'formation',key:'shield'});
  }
  clearNavSpatialGrid();
  if(name==='bow')miniatureOrder({type:'attack',targetId:a.id,...enemyGroundTile(a)});
  else miniatureOrder({type:'hold'});

  const slot=mixed?0:4;
  const dt=name==='interrupt'?.025:.04;
  const keepHp=s.hp;
  let blockerMoved=false,manualStarted=false,origX=0,origZ=0;

  // Settle past initial 2s countdown for directed long-window scenes
  if(name==='cf34_double'||name==='blocked_return'){
   const oc=tuning.chance;tuning.chance=0;
   for(let k=0;k<64;k++){s.hp=keepHp;tick(.04);}
   tuning.chance=oc;
   const g=individualVisuals.get(s.id),m4=g.members.get(4);
   origX=footX(m4);origZ=footZ(m4);
   if(name==='blocked_return'){
    // Move surviving followers back so Bran's outward step is clear initially
    for(const p of g.members.values())if(p.slot!==4){p.off.x=-.45;p.off.z=-.45;p.home.x=-.45;p.home.z=-.45;}
   }
   if(isC06){
    const ch={links:[{},{},{}]};
    if(planFoot(s,g,ch,m4,a,state.time,.17,-1,1.20,true,.48,occupationNeighborGrid())==='start'){
     g.chains.push(ch);manualStarted=true;
    }
   }else{
    // On C05 reference side, plan equivalent single lateral step for visual contrast
    const ch={u:1,v:0,links:[{},{},{}]};
    if(planFoot(s,g,ch,m4,a,state.time,.17,occupationNeighborGrid())==='start'){
     g.chains.push(ch);manualStarted=true;
    }
   }
  }

  const totalFrames=name==='interrupt'?90:name==='cf34_double'?105:name==='blocked_return'?90:name==='crowded_shield'?100:150;
  for(let j=0;j<totalFrames;j++){
   if(name==='cf34_double'||name==='blocked_return')s.hp=keepHp;
   if(name==='interrupt'&&j===20){
    miniatureOrder({type:'attack',targetId:a.id,...enemyGroundTile(a)});
   }
   tick(dt);drawFlights(1);
   const g=individualVisuals.get(s.id),m=g.members.get(slot),f=m.foot,p=miniatureHistory.get(s.id*8+slot);
   if(name==='blocked_return'&&isC06&&!blockerMoved&&f.paused){
    // Slide a follower onto Bran's vacated origin during the pause!
    const peer=[...g.members.values()].find(v=>v.slot!==4);
    if(peer){peer.off.x=origX;peer.off.z=origZ;peer.home.x=origX;peer.home.z=origZ;blockerMoved=true;}
   }
   const span=name==='field'?16.6:name==='cf34_double'?1.35:name==='blocked_return'?1.75:name==='interrupt'?1.95:2.5;
   const yawCam=name==='cf34_double'?2.65:name==='interrupt'?2.85:0;
   Object.assign(cameraRig,{x:s.x-MAP_CENTER.x,z:s.z-(H-1)/2+.18,span,yaw:yawCam});resize();
   const rgb=view().rgb;
   project.set(p.x,p.ground+.005,p.z).project(camera);
   const x=Math.round(160*(1+project.x)),y=Math.round(120*(1-project.y));
   if(name!=='field'){
    for(let k=-6;k<=6;k++){
     const px=x+k,py=(y+6-Math.abs(k)/2)|0;
     if(px>=0&&px<320&&py>=0&&py<240){
      const idx=3*(py*320+px);rgb[idx]=255;rgb[idx+1]=230;rgb[idx+2]=100;
     }
    }
   }
   fs.writeSync(fd,rgb);
   console.log(JSON.stringify([name,j,+state.time.toFixed(3),slot,x,y,p.faceReason,p.faceId,
    !!f?.active,!!f?.paused,f?.stage||null,p.wfPhase||null,f?.returnSkip||null,
    +(f?.covered||0).toFixed(4),+(p.wfLLift||0).toFixed(4),+(p.wfRLift||0).toFixed(4)]));
  }
 }
})();
