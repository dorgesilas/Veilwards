const linkWriter=captainArm;
let linkRole='',linkPass=0;
captainArm=(type,side,e,h)=>{
 linkWriter(type,side,e,h);
 if(type!==linkRole)return;
 const inv=miniRoot.clone().invert();
 function end(i,y){
  const m=new THREE.Matrix4();miniSleeves.getMatrixAt(miniSleeves.count-i,m);
  return new THREE.Vector3(0,y,0).applyMatrix4(m).applyMatrix4(inv)
 }
 const a=end(2,0),b=end(2,1),c=end(1,1);
 console.log(JSON.stringify([type,side,linkPass,state.time,a.distanceTo(b),b.distanceTo(c),a.clone().sub(b).angleTo(c.clone().sub(b))*180/Math.PI,...a,...b,...c].map(v=>typeof v==='number'?+v.toFixed(6):v)));
};
