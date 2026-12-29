// Reconstruct the four spans from submitted instances in each captain's
// tilted coat frame. Sample intermediate poses, including the return to idle.
(()=>{
 const arm=captainArm,rig=new THREE.Matrix4(),local=new THREE.Matrix4(),world=new THREE.Matrix4();
 let last,prev,now,record,measure;
 function sample(type,left,right){
  const lines=[left,right];
  const gap=(p,q)=>p.distanceTo(q);
  const at=(p,q,t)=>new THREE.Vector3().lerpVectors(p,q,t);
  for(const [i,[root,elbow,hand]] of lines.entries()){
   const side=i?1:-1;
   record.socket=Math.min(record.socket,root.z,side*root.x);
   record.travel=Math.max(record.travel,root.z);
   record.embed=Math.max(record.embed,Math.hypot(root.x/(type==='archer'?.053:type==='healer'?.056:.063),root.z/(type==='healer'?.054:.058)));
   record.front=Math.min(record.front,elbow.z,hand.z);
   record.hand=Math.min(record.hand,Math.hypot(hand.x,hand.z));
   for(let k=0;k<=10;k++){
    const v=at(elbow,hand,k/10);
    record.cuff=Math.min(record.cuff,Math.hypot(v.x,v.z));
   }
  }
  record.pair=Math.min(record.pair,gap(left[2],right[2]));
  for(let j=0;j<2;j++)for(let k=0;k<2;k++){
   const a=new THREE.Line3(left[j],left[j+1]),b=new THREE.Line3(right[k],right[k+1]);
   const v=new THREE.Vector3(),p=new THREE.Vector3();
   for(let i=0;i<=12;i++){
    a.at(i/12,v);b.closestPointToPoint(v,true,p);
    record.arms=Math.min(record.arms,gap(p,v));
   }
  }
  record.samples++;
 }
 captainArm=(type,side,elbow,hand)=>{
  arm(type,side,elbow,hand);
  if(type!==measure)return;
  rig.copy(miniRoot).invert();
  const c=new THREE.Color();miniSleeves.getColorAt(miniSleeves.count-2,c);
  const coat=new THREE.Color(type==='healer'?robe:colors[type]);
  if(Math.max(...c.toArray().map((x,i)=>Math.abs(x-coat.toArray()[i])))>1e-6)throw Error('sleeve');
  function point(j,y){
   miniSleeves.getMatrixAt(miniSleeves.count+j,world);local.multiplyMatrices(rig,world);
   return new THREE.Vector3(0,y,0).applyMatrix4(local);
  }
  const line=[point(-2,0),point(-2,1),point(-1,1)];
  if(line[1].distanceTo(point(-1,0))>2e-6||line[2].distanceTo(hand)>2e-6)throw Error('link');
  if(side<0){last=line;return}
  now=[last,line];
  for(let n=1;n<=8;n++)sample(type,...now.map((l,j)=>l.map((p,k)=>prev?p.clone().lerp(prev[j][k],1-n/8):p)));
  prev=now;
 };
 for(const role of Object.keys(lanes)){
  record={role,front:1,hand:1,cuff:1,pair:1,socket:1,travel:0,embed:0,arms:1,samples:0};
  for(const clock of [[40],[20],[9,31,27,13,16,24,33,7]])for(const form of ['balanced','spear','shield']){
   measure=null;boot();enterRole(role);unit=liveRole(role);
   const s=unit,e=state.enemies[0];state.enemies=role==='healer'?[]:[e];
   Object.assign(e,{x:s.x,z:s.z+1.15});clearNavSpatialGrid();
   action(s.id,{type:'formation',key:form});miniatureOrder({type:'hold'});
   if(role==='healer')woundRole('vanguard','50');
   prev=null;measure=role;
   for(let i=0;i<300;i++){
    if(i===114)marchTo(2);
    if(i===160)miniatureOrder({type:'hold'});
    if(i===185)marchTo(6);
    if(i===215)miniatureOrder({type:'hold'});
    tick(clock[i%clock.length]/1000);
    if(i%30===0){
     const old=now;tick(0);
     for(let j=0;j<2;j++)for(let k=0;k<3;k++)if(old[j][k].distanceTo(now[j][k])>2e-6)throw Error('redraw '+role);
    }
   }
  }
  console.log(JSON.stringify(record));
  if(record.samples!==22320||record.socket<=0||record.embed>=1||record.front<=0||record.hand<=.08||record.cuff<=.078||record.arms<=.032||record.pair<=.04)throw Error("captain clearance "+role);
 }
})();
