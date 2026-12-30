// Read contact endpoints back from the submitted instances in the tilted coat.
(()=>{
 const put=submitMiniature;
 const out={support:0,nock:0,raised:0,gripX:0,samples:0,draw:0};
 const inv=new THREE.Matrix4(),q=inv.clone();
 function pt(mesh,j,y){
  mesh.getMatrixAt(mesh.count-j,q);
  return new THREE.Vector3(0,y,0).applyMatrix4(q).applyMatrix4(inv);
 }
 submitMiniature=(s,i,m,...args)=>{
  put(s,i,m,...args);
  if(s.type!=='archer'||i!==4||!m.bow)return;
  inv.copy(miniRoot).invert();
  const left=pt(miniSleeves,3,1),right=pt(miniSleeves,1,1);
  out.samples++;
  out.gripX=Math.max(out.gripX,Math.abs(left.x+.120));
  for(const j of [2,4])out.support=Math.max(out.support,left.distanceTo(pt(bowWood,j,-.5)));
  if(m.bow.pull>0)out.draw++;
  if(Math.max(m.bow.raise,m.bow.pull)===1){
   out.raised++;
   for(const j of [1,2])out.nock=Math.max(out.nock,right.distanceTo(pt(bowCord,j,.5)));
  }
 };
 process.on('exit',()=>{
  console.log(JSON.stringify(out));
  if(!out.raised||Math.max(out.gripX,out.support,out.nock)>2e-6)process.exitCode=1;
 });
})();
