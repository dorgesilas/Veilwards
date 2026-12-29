// Installed in memory in place of the final requestAnimationFrame only.
// Use the real renderer and camera. Return the WebGL color buffer immediately.
window.drill=(role,stage,yaw,wide)=>{
 chosenRole=role;resetMiniatures();enterRole(role);
 const s=liveRole(role),heal=role==='healer',a=heal?liveRole('vanguard'):state.enemies[0];
 if(!wide)state.squads=heal?[s,a]:[s];
 state.enemies=[];
 miniatureOrder({type:'hold'});
 function advance(n){
  for(let i=0;i<n;i++){
   miniatureStep(.04);beginInfantry();beginBannerFrame();beginMiniatures();
   prepareIndividualVisuals(state.time);startDraw(true,true);
   for(const u of state.squads)drawSquad(u,state.time);
   finishBannerFrame();endInfantry();finishMiniatures();finishDraw();
  }
 }
 advance(5);
 if(stage==='motion')marchTo(11);
 else if(stage!=='idle'){
  if(heal){Object.assign(a,{x:s.x+1.4,z:s.z});woundRole('vanguard','50')}
  else{state.enemies=[a];Object.assign(a,{x:s.x,z:s.z+(role==='archer'?2.4:1.24)})}
  clearNavSpatialGrid();
 }
 if(stage==='interrupted'){advance(role==='archer'?10:4);marchTo(2)}
 advance(({idle:4,load:role==='archer'?9:3,contact:role==='archer'?13:role==='healer'?7:8,recovery:role==='archer'?15:11,interrupted:2,motion:14})[stage]);
 const p=miniatureHistory.get(s.id*8+4);
 Object.assign(cameraRig,{x:p.x,z:p.z,span:wide?16.6:1,yaw:p.yaw+yaw});
 const offset=wide?0:(p.ground+.32)*CAMERA_RADIUS/CAMERA_HEIGHT;
 cameraRig.x-=offset*Math.sin(cameraRig.yaw);cameraRig.z-=offset*Math.cos(cameraRig.yaw);resize();render();
 const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
 // Count exact sRGB colors in a small window at each projected grip,
 // sleeve and head. Occluded targets can have zero visible pixels.
 const samples={},matrix=new THREE.Matrix4();
 function pixels(name,mesh,index,v,color){
  mesh.getMatrixAt(index,matrix);v.applyMatrix4(matrix).project(camera);
  const x=Math.round((1+v.x)*w/2),y=Math.round((1+v.y)*h/2);
  const r=wide?2:11,n=2*r+1,a=new Uint8Array(n*n*4);
  gl.readPixels(x-r,y-r,n,n,gl.RGBA,gl.UNSIGNED_BYTE,a);
  let k=0;
  for(let i=0;i<a.length;i+=4)if(((a[i]<<16)|(a[i+1]<<8)|a[i+2])===color)k++;
  samples[name]=[x,h-y,k];
 }
 const face=heal?miraBody:captainBodies[role],skinRGB=palms.material.color.getHex();
 pixels('head',face,0,new THREE.Vector3(0,.4,.076),skinRGB);
 if(!wide){
  // Only this captain is in the close field (Mira's patient is offscreen).
  // Find the captain by its submitted root, independent of squad order.
  face.getMatrixAt(0,matrix);
  const root=new THREE.Vector3(0,.3,0).applyMatrix4(matrix);
  const spans=[];
  for(let j=0;j<miniSleeves.count;j+=4){
   miniSleeves.getMatrixAt(j,matrix);
   spans.push([new THREE.Vector3().setFromMatrixPosition(matrix).distanceTo(root),j]);
  }
  const start=spans.sort((a,b)=>a[0]-b[0])[0][1];
  for(let i=0;i<2;i++){
   pixels('grip'+i,miniSleeves,start+2*i+1,new THREE.Vector3(0,1,0),skinRGB);
   pixels('upper'+i,miniSleeves,start+2*i,new THREE.Vector3(0,.7,0),(heal?upperPaint:miniKits[role].color).getHex());
  }
 }
 return {url:renderer.domElement.toDataURL('image/png'),t:state.time,role,stage,yaw,wide,
  samples,renderer:gl.getParameter(gl.RENDERER),pose:[individualVisuals.get(s.id).captain?.raise,p.load,p.extend,p.pull,p.lean,p.rise],palms:palms.count};
};
