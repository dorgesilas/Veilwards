// Prepend to wood.js. For each slab along a box, take the lowest of
// its eight corners and the highest tile under its entire xz rectangle.
(()=>{
 const original=bowSpan,arm=captainArm;
 const inv=new THREE.Matrix4(),matrix=inv.clone(),local=inv.clone();
 const v=new THREE.Vector3(),a=v.clone(),b=v.clone(),c=v.clone();
 const stats={wood:1,string:1,terrain:1,maxError:0,minBend:180,maxBend:0,spans:0};
 let enabled=false,edge;
 captainArm=(type,side,e,h)=>{
  arm(type,side,e,h);
  if(type!=='archer')return;
  enabled=true;
 };
 const submit=submitMiniature;
 submitMiniature=(s,i,m,...rest)=>{
  enabled=i===4&&s.type==='archer';submit(s,i,m,...rest);
  if(!enabled)return;
  inv.copy(miniRoot).invert();
  for(const j of [4,2]){
   miniSleeves.getMatrixAt(miniSleeves.count-j,matrix);
   local.multiplyMatrices(inv,matrix);
   a.set(0,0,0).applyMatrix4(local);b.set(0,1,0).applyMatrix4(local);
   miniSleeves.getMatrixAt(miniSleeves.count-j+1,matrix);
   c.set(0,1,0).applyMatrix4(matrix).applyMatrix4(inv);
   stats.maxError=Math.max(stats.maxError,Math.abs(a.distanceTo(b)-.094),Math.abs(c.distanceTo(b)-.094));
   const bend=a.sub(b).angleTo(c.sub(b))*180/Math.PI;
   stats.minBend=Math.min(stats.minBend,bend);stats.maxBend=Math.max(stats.maxBend,bend);
  }
  enabled=false;
 };
 bowSpan=(mesh,...args)=>{
  original(mesh,...args);
  if(!enabled||mesh!==bowWood&&mesh!==bowCord)return;
  const key=mesh===bowWood?'wood':'string',box=mesh.geometry;
  if(!box.boundingBox)box.computeBoundingBox();
  const {x,z}=box.boundingBox.max;
  mesh.getMatrixAt(mesh.count-1,matrix);
  local.multiplyMatrices(inv.copy(miniRoot).invert(),matrix);
  stats.spans++;
  for(let i=0;i<32;i++){
   let xl=Infinity,xr=-Infinity,zl=Infinity,zr=-Infinity,low=Infinity;
   for(let k=0;k<8;k++){
    const u=k&1?x:-x,w=k&2?z:-z,y=(i+(k>>2))/32-.5;
    stats[key]=Math.min(stats[key],-.102828309-v.set(u,y,w).applyMatrix4(local).x);
    v.set(u,y,w).applyMatrix4(matrix);
    const X=v.x+MAP_CENTER.x,Z=v.z+(H-1)/2;
    xl=Math.min(xl,X);xr=Math.max(xr,X);zl=Math.min(zl,Z);zr=Math.max(zr,Z);low=Math.min(low,v.y);
   }
   for(let X=Math.round(xl);X<=Math.round(xr);X++)for(let Z=Math.round(zl);Z<=Math.round(zr);Z++)
    stats.terrain=Math.min(stats.terrain,low-terrain(X,Z));
  }
 };
 process.on('exit',()=>console.log(JSON.stringify(stats)));
})();
