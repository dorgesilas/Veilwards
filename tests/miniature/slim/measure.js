// Read actual triangle vertices, including end caps, in each body's yaw frame.
function dimensions(vertices){
 const size=new THREE.Box3().setFromPoints(vertices).getSize(new THREE.Vector3());
 return [size.x,size.z,size.y].map(v=>+v.toFixed(6));
}
function vertices(batch,transform){
 const a=batch.geometry.attributes.position;
 return Array.from({length:a.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(transform));
}
function colorsOf(batch,index,end){
 const tint=batch.material.color.clone(),a=batch.geometry.attributes.color;
 if(batch.instanceColor){
  const c=new THREE.Color();batch.getColorAt(index,c);tint.multiply(c);
 }
 const values=new Set();
 for(let i=0;i<end;i++){
  const c=new THREE.Color().fromBufferAttribute(a,i).multiply(tint);
  values.add(c.getHexString());
 }
 return Array.from(values);
}
function measure(role){
 const kit=miniKits[role],identity=new THREE.Matrix4();
 const body=vertices(kit.body,identity);
 // The first two 10-sided four-ring solids each use 76 triangles.
 const count=76*3;
 ensure(body.length===256*3,'body layout');
 const parts={tunic:dimensions(body.slice(0,count)),mantle:dimensions(body.slice(count,2*count)),
  head:dimensions(body.slice(2*count)),boot:dimensions(vertices(miniBoots,identity)),
  sleeve:dimensions(vertices(miniSleeves,identity)),weapon:dimensions(vertices(kit.weapon,identity))};
 const paint=colorsOf(kit.body,0,2*count);
 const members=models.filter(m=>m.type===role).map((p,i)=>{
  const inverse=matrix(kit.body,i).invert(),slot=models.indexOf(p);
  const local=(batch,j)=>vertices(batch,inverse.clone().multiply(matrix(batch,j)));
  const limbs=[],sleeves=[];
  for(let j=0;j<4;j++){
   const k=4*slot+j,v=local(miniSleeves,k);
   limbs.push(...v);
   sleeves.push({size:dimensions(v),paint:colorsOf(miniSleeves,k,v.length)});
  }
  const dressed=[...body,...limbs,...local(miniBoots,2*slot),...local(miniBoots,2*slot+1)];
  return {id:p.id,stride:p.stride,sleeves,figure:dimensions(dressed),
   equipped:dimensions([...dressed,...local(kit.weapon,i)])};
 });
 return {parts,paint,members};
}
