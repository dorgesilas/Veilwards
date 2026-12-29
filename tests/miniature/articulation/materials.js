// Attach ahead of the existing arms.js sweep. Validate rendered inputs,
// including the tapered end vertices against every actual palm triangle.
(()=>{
 const fixed=process.argv[2]==='P03-C10',arm=captainArm,stats={};
 const check=(test,what)=>{if(!test)throw Error(what)};
 const sleeve=miniSleeves.geometry.attributes,white=new THREE.Color(0xffffff);
 const hex=(attr,i)=>new THREE.Color().fromBufferAttribute(attr,i).getHexString();
 const tint=(mesh,i)=>{const c=new THREE.Color();mesh.getColorAt(i,c);return c.getHexString()};
 const mesh=palms.geometry,point=i=>new THREE.Vector3().fromBufferAttribute(mesh.attributes.position,mesh.index.getX(i));
 const planes=[],cap=[];
 for(let j=0;j<mesh.index.count;j+=3)
  planes.push(new THREE.Plane().setFromCoplanarPoints(point(j),point(j+1),point(j+2)));
 for(let j=0;j<sleeve.position.count;j++){
  check(hex(sleeve.color,j)==='ffffff','nonwhite sleeve');
  if(sleeve.position.getY(j)>1.14)cap.push(new THREE.Vector3().fromBufferAttribute(sleeve.position,j));
 }
 check(cap.length&&miniPaint.vertexColors&&miniPaint.color.equals(white)&&miniPaint.isMeshBasicMaterial,'sleeve material');
 check(palms.material.isMeshBasicMaterial&&!palms.instanceColor&&!palms.material.map,'skin finish');
 function inspect(role){
  const mira=role==='healer',body=mira?miraBody:captainBodies[role],c=body.geometry.attributes.color;
  check(body.material===miniPaint&&!body.instanceColor&&!miniPaint.map,'coat');
  const rings=(n,k)=>6*(n*(k-1)+n-2),n=mira?8:10,coat=hex(c,0);
  for(let i=0;i<rings(n,5);i++)check(hex(c,i)===coat,'coat shading');
  // Head follows the skirt/torso and trim rings, then scarf, hair tie
  // or sash ornaments as authored in commandCoat and supportBody.
  const sphere=mira?144:270;
  const start=rings(n,5)+(mira?2:1)*rings(n,2)+(mira?0:role==='archer'?4:3)*sphere;
  const face=new Set(Array.from({length:sphere},(_,i)=>hex(c,start+i)));
  const palm=palms.material.color.getHexString();
  check(fixed?face.size===1&&face.has(palm):face.size>1,'head tint '+role);
  return stats[role]={role,coat,palm,faceColors:face.size,arms:0,hands:0,gripError:0,capInset:1};
 }
 captainArm=(role,side,e,h)=>{
  const staged=fixed&&role!=='healer';
  const before=staged?extraPalms:palms.count;
  arm(role,side,e,h);
  const r=stats[role]||inspect(role);
  r.arms++;r.upper=tint(miniSleeves,miniSleeves.count-2);r.lower=tint(miniSleeves,miniSleeves.count-1);
  r.cuff=cuffs[role].getHexString();
  check(r.upper===r.coat&&r.lower===(fixed?r.coat:r.cuff),'cloth');
  if(!fixed)return; // C09 Mira places her two palms separately in equipMira
  check(wrists.material.isMeshBasicMaterial&&wrists.material.color.equals(white)&&
        tint(wrists,wrists.count-1)===r.cuff&&(staged?extraPalms:palms.count)===before+1,'wrist');
  const palm=new THREE.Matrix4(),lower=new THREE.Matrix4(),v=new THREE.Vector3();
  palms.getMatrixAt(staged?palms.instanceMatrix.count-extraPalms:before,palm);miniSleeves.getMatrixAt(miniSleeves.count-1,lower);
  r.gripError=Math.max(r.gripError,v.setFromMatrixPosition(palm).distanceTo(h.clone().applyMatrix4(miniRoot)));
  lower.premultiply(palm.invert());
  for(const p of cap){
   v.copy(p).applyMatrix4(lower);
   for(const plane of planes)r.capInset=Math.min(r.capInset,-plane.distanceToPoint(v));
  }
  r.hands++;
  check(r.capInset>0&&r.gripError<2e-6,'palm '+JSON.stringify(r));
 };
 process.on('exit',()=>console.log(JSON.stringify({tag:process.argv[2],stats})));
})();
