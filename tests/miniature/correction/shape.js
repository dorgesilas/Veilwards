(()=>{
 boot();tick(0);
 const out={};
 for(const name of ['barrel','neck','thigh','shin','hoof','knight','archer','arm','lance','shade','infantry']){
  const g=(name==='infantry'?miniKits.lancer.body:mountedParts.get(name)).geometry;
  g.computeBoundingBox();
  const box=g.boundingBox,pos=g.attributes.position;
  let area=0,head=0,torso=0;
  for(let j=0;j<pos.count;j+=3){
   area+=new THREE.Triangle().setFromAttributeAndIndices(pos,j,j+1,j+2).getArea();
   for(let k=j;k<j+3;k++){
    const y=pos.getY(k),x=Math.abs(pos.getX(k));
    if(y>.34)head=Math.max(head,2*x);
    if(y>.23&&y<.32)torso=Math.max(torso,2*x);
   }
  }
  out[name]={size:box.getSize(new THREE.Vector3()).toArray(),area,head,torso};
 }
 const matrix=(key,i)=>{const m=new THREE.Matrix4();mountedParts.get(key).getMatrixAt(i,m);return m};
 const neck=mountedParts.get('neck').geometry.attributes.position;
 let min=Infinity;
 for(let i=0;i<12;i++){
  const m=matrix('neck',i>>1).invert().multiply(matrix('rein',i));
  const bent=mountedParts.get("rein").geometry.attributes.position.count>24;
  for(let j=bent?36:0;j<neck.count;j+=3){
   const tri=new THREE.Triangle().setFromAttributeAndIndices(neck,j,j+1,j+2);
   for(let k=0;k<=100;k++){
    const bits=[[.066,.157,.351],[.081,.195,.143],[0,.217,.088]],n=k<50?0:1;
    const p=(bent?new THREE.Vector3(...bits[n]).lerp(new THREE.Vector3(...bits[n+1]),k/50-n):new THREE.Vector3(0,k/100,0)).applyMatrix4(m);
    min=Math.min(min,tri.closestPointToPoint(p,new THREE.Vector3()).distanceTo(p));
   }
  }
 }
 out.rein=min;
 console.log(JSON.stringify(out));
})();
