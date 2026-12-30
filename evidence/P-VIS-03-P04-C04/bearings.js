// World-space direction from body/weapon matrices, without faceReason or faceAim.
(()=>{
 const old=submitMiniature,emit=launchStreak;
 let s,watch;
 const read=(mesh,j=1)=>{const a=new THREE.Matrix4();mesh.getMatrixAt(mesh.count-j,a);return a};
 const end=(mesh,j,y)=>new THREE.Vector3(0,y,0).applyMatrix4(read(mesh,j));
 const yaw=v=>Math.atan2(v.x,v.z);
 launchStreak=(p,b,...rest)=>{emit(p,b,...rest);b.measure=p.t};
 submitMiniature=(u,i,m,...args)=>{
  old(u,i,m,...args);if(!watch||s!==u)return;
  const p=miniatureHistory.get(s.id*8+i),kit=miniKits[s.type],b=m.bow;
  const q=b?.shot||(m.captain?captainBeats.get(s):m.response);
  if(!q||q.closed||!(b?b.measure===p.t:m.captain?p.extend>.63:m.gesture.swing>.60))return;
  const body=read(m.captain?captainBodies[s.type]:kit.body);
  const pos=new THREE.Vector3().setFromMatrixPosition(body);
  const e=b?q:q.target,aim=Math.atan2(e.x-MAP_CENTER.x-pos.x,e.z-(H-1)/2-pos.z);
  const axis=b?end(bowWood,4,-.5).sub(end(bowCord,1,.5)):end(kit.weapon,1,.3).sub(end(kit.weapon,1,0));
  const heading=Math.atan2(body.elements[8],body.elements[10]);
  console.log(JSON.stringify([s.type,i,p.t,e.id,q.variant,aim,heading,yaw(axis),!!m.foot?.placed,p.extend,m.gesture.swing]));
 };
 for(const role of ['vanguard','lancer','archer'])for(const reduced of [false,true]){
  watch=false;boot();enterRole(role);s=unit=liveRole(role);
  const [a,b]=state.enemies;state.squads=[s];state.enemies=reduced?[a]:[a,b];
  Object.assign(a,{x:s.x-.72,z:s.z+(role==='archer'?2:.62)});Object.assign(b,{x:s.x+.76,z:a.z});
  if(reduced){selectTrainingDamageTarget('ally',s.id);applyTrainingDamage('75')}
  clearNavSpatialGrid();miniatureOrder({type:'hold'});watch=true;
  for(let j=0;j<200;j++)tick(.04);
 }
})();
