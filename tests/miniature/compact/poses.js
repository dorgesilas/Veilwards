// Instrument the submitted instances, never the source coordinates alone.
let trackRole,pass=0;
(()=>{
 const original=poseCaptain,arm=captainArm,tag=process.argv[2];
 const fd=fs.openSync('dist/'+tag+'-points','w'),rig=fs.openSync('dist/'+tag+'-kael','w');
 const world=new THREE.Matrix4(),local=world.clone(),inverse=world.clone();
 let record;
 function relative(mesh,i){
  mesh.getMatrixAt(mesh.count+i,world);
  return local.multiplyMatrices(inverse,world);
 }
 const point=(index,y)=>new THREE.Vector3(0,y,0).applyMatrix4(relative(miniSleeves,index));
 captainArm=(type,side,elbow,hand)=>{
  const authored=record&&elbow.toArray();
  arm(type,side,elbow,hand);
  if(!record)return;
  inverse.copy(miniRoot).invert();
  const a=point(-2,0),b=point(-2,1),c=point(-1,1);
  const upper=a.distanceTo(b),fore=b.distanceTo(c);
  record.arms.push({side,authored,a:a.toArray(),b:b.toArray(),c:c.toArray(),upper,fore,
   bend:a.clone().sub(b).angleTo(c.clone().sub(b))*180/Math.PI});
 };
 poseCaptain=(s,m,p,kit,size)=>{
  if(trackRole!==s.type)return original(s,m,p,kit,size);
  const start=miniRoot.clone().invert();
  record={role:s.type,pass,t:p.t,arms:[]};
  original(s,m,p,kit,size);
  const beat=captainBeats.get(s),b=m.bow;
  const phase=m.support?(m.cue?(p.t-m.cue.start<.16?'rise':p.t-m.cue.start<.29?'peak':'return'):''):
   b?(b.pending?(b.pull?'draw':'prepare'):b.pull?'release':b.raise?'ready':''):
   p.extend>.6?'peak':p.load>.05?'load':p.extend>0?'return':p.stance>.3?'guard':'';
  Object.assign(record,{phase:phase||(p.gait>.1?'march':'carry'),variant:beat?.variant,
   state:[p.load,p.extend,p.stance,p.gait,b?.pull,b?.raise,m.raise]});
  fs.writeSync(fd,JSON.stringify(record)+'\n');
  if(s.type==='lancer'){
   const shaft=relative(kit.weapon,-1).toArray();
   inverse.copy(start);
   const legs=[-1,-2,-3,-4].map(i=>relative(captainLegs,i).toArray());
   const boots=[-1,-2].map(i=>relative(miniBoots,i).toArray());
   fs.writeSync(rig,JSON.stringify([pass,p.t,record,shaft,legs,boots])+'\n');
  }
  record=null;
 };
})();
