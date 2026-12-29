// Check in the submitted coat frame, including all hood and side hair vertices.
(()=>{
 const tag=process.argv[2],film=process.env.FILM,view=film&&softwareView(),file=film&&fs.openSync('dist/'+tag+'.rgb','w');
 const mat=new THREE.Matrix4(),inv=mat.clone(),local=mat.clone(),pt=new THREE.Vector3();
 const body=captainBodies.archer,pos=body.geometry.attributes.position;
 // torso and belt rings followed by four accessory spheres
 const first=6*(40+8+10+8)+4*270;
 let left=Infinity;
 for(let i=first;i<pos.count;i++)left=Math.min(left,pos.getX(i));
 const ray=new THREE.Ray(),tri=new THREE.Triangle(),hit=new THREE.Vector3();
 const report={tag,left,wood:1,string:1,ground:1,contact:{},frames:0,draw:0};
 function check(batch,n,key){
  for(let j=batch.count-n;j<batch.count;j++){
   batch.getMatrixAt(j,mat);local.multiplyMatrices(inv,mat);
   const a=new THREE.Vector3(0,-.5,0).applyMatrix4(local),b=new THREE.Vector3(0,.5,0).applyMatrix4(local);
   const radius=key==='wood'?.0142:.00425;
   report[key]=Math.min(report[key],left-Math.max(a.x,b.x)-radius);
   for(let k=0;k<=64;k++){const y=k/64-.5;
    pt.set(0,y,0).applyMatrix4(mat);
    report.ground=Math.min(report.ground,pt.y-terrain(pt.x+MAP_CENTER.x,pt.z+(H-1)/2));
   }
   if(report[key]>0||report.contact[key])continue;
   ray.set(a,b.clone().sub(a).normalize());
   for(let k=first;k<pos.count;k+=3){
    tri.setFromAttributeAndIndices(pos,k,k+1,k+2);
    if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit)&&hit.distanceTo(a)<=a.distanceTo(b)){
     report.contact[key]={frame:report.frames,vertex:k,hit:hit.toArray()};break;
    }
   }
  }
 }
 for(const ridge of film?[false]:[false,true]){
  boot(ridge);enterRole('archer');unit=liveRole('archer');
  const s=unit,e=state.enemies[0];state.squads=[s];state.enemies=[];
  if(ridge){tick(0);marchTo(11)}
  for(let i=0;i<(ridge?240:film?125:320);i++){
   if(ridge){if(i===120)marchTo(2)}else{
   if(e&&(i===24||i===85)){state.enemies=[e];Object.assign(e,{x:s.x,z:s.z+2});clearNavSpatialGrid();miniatureOrder({type:'hold'})}
   if(i===95||i===145)marchTo(11);
   if(i===110||i===235)marchTo(2);
   if(i===125)miniatureOrder({type:'move',x:7,z:6});
   }
   tick(.04);const p=miniatureHistory.get(s.id*8+4);
   body.getMatrixAt(0,inv);inv.invert();report.frames++;report.draw=Math.max(report.draw,p.pull);
   check(bowWood,4,'wood');check(bowCord,2,'string');
   if(film){Object.assign(cameraRig,{x:p.x+.14,z:p.z+.12,span:1.15,yaw:-.89});resize();fs.writeSync(file,view().rgb)}
  }
 }
 console.log(JSON.stringify(report));
 if(!film&&tag!=='P03-C10'&&Math.min(report.wood,report.string,report.ground)<=0)throw Error('clearance');
})();
