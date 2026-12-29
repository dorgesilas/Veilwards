// Independent swept distance measurement in the live lane. Use actual
// submitted buffers and peer centers across frames, including the butt.
(()=>{
function endpoint(b,j,y){
 const a=new THREE.Matrix4();b.getMatrixAt(j,a);
 return new THREE.Vector3(0,y,0).applyMatrix4(a);
}
for(const role of ['vanguard','lancer'])for(let form=0;form<3;form++){
 boot();enterRole(role);unit=liveRole(role);const s=unit,spear=role==='lancer';
 for(let i=0;i<form;i++)controls[26].click();
 tick(0);if(spear)cycleTargets();attackLane();
 let prior,prevTip,lowered=Infinity,minimum=Infinity,step=0,blocked=0,maxDrop=0,old=1,unsafe=0,first;
 const beats=[],batch=miniKits[role].weapon;
 for(let i=0;i<310;i++){
  tick(.04);
  const p=miniatureHistory.get(s.id*8+4),b=captainBeats.get(s);
  if(p.open<.99)blocked++;
  if(!p.clear)unsafe++;
  maxDrop=Math.max(maxDrop,old-p.open);old=p.open;
  if(b&&Math.abs(state.time-b.at-.24)<.00001)beats.push([b.id,b.variant,p.open,p.extend]);
  const a=endpoint(batch,4,spear?-.168:.061),z=endpoint(batch,4,spear?.54:.306);
  if(prevTip)step=Math.max(step,z.distanceTo(prevTip));
  prevTip=z;
  const frame=[];
  for(let j=0;j<4;j++){
   const q=miniatureHistory.get(s.id*8+j);
   const left=new THREE.Vector2(a.x-q.x,a.z-q.z),right=new THREE.Vector2(z.x-q.x,z.z-q.z);
   frame.push([left,right]);
   if(!prior)continue;
   for(let k=1;k<=8;k++){
    const u=prior[j][0].clone().lerp(left,k/8),v=prior[j][1].clone().lerp(right,k/8).sub(u);
    const d=u.addScaledVector(v,clamp(-u.dot(v)/(v.lengthSq()||1),0,1)).length();
    if(d<minimum){minimum=d;first=[i,j,p.open]}
    if(v.length()>.28)lowered=Math.min(lowered,d);
   }
  }
  prior=frame;
 }
 if(unsafe||minimum<(spear?.19:.125)-1e-6)throw Error("swept clearance");
 console.log(JSON.stringify({role,formation:s.formation,minimum,first,lowered,step,maxDrop,unsafe,blocked,beats}));
}
})();
