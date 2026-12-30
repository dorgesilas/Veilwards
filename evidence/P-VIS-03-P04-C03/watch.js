// World submission trace. Local neutral comparison uses the sleeve and
// blade matrices, independently of the facing and gesture predicates.
(()=>{
 const tag=process.argv[2],film=process.env.FILM;
 const fd=fs.openSync('dist/'+tag+(film?'-turn.rgb':'-watch'),'w');
 const view=film&&softwareView(.6),submit=submitMiniature;
 let s,A,B,scenario,clock,dt,frame,orders,write=false;
 const mat=(o,j)=>{const r=new THREE.Matrix4();o.getMatrixAt(o.count+j,r);return r};
 const yaw=(q,j)=>Math.atan2(q.elements[j],q.elements[j+2]);
 submitMiniature=(u,i,m,...args)=>{
  submit(u,i,m,...args);
  if(!write||u!==s||film)return;
  const p=miniatureHistory.get(u.id*8+i),kit=miniKits[u.type];
  const body=mat(m.captain?captainBodies[u.type]:kit.body,-1),blade=mat(kit.weapon,-1);
  const inv=body.clone().invert(),hand=new THREE.Vector3(0,1,0).applyMatrix4(mat(miniSleeves,-1)).applyMatrix4(inv);
  const local=inv.clone().multiply(blade),tip=new THREE.Vector3(0,.306,0).applyMatrix4(local);
  const q=m.captain?captainBeats.get(s):m.response||m.strokeCue;
  const world=new THREE.Vector3().setFromMatrixPosition(body),x=world.x+MAP_CENTER.x,z=world.z+(H-1)/2;
  const bearing=e=>e?[e.id,e.x,e.z,Math.atan2(e.x-x,e.z-z),guardObservable(e)&&state.enemies.includes(e)]:null;
  let neutral;
  if(!m.captain&&s.type==='vanguard'){
   const g=p.guard,o=p.bladeOpen??1,angle=(.76+.48*g)*o;
   const grip=new THREE.Vector3(.082,.207+.033*g,.049+.042*g*o);
   const end=grip.clone().addScaledVector(new THREE.Vector3(Math.sin(.18)*Math.sin(angle),Math.cos(angle),Math.cos(.18)*Math.sin(angle)),.306);
   neutral=[grip.distanceTo(hand),end.distanceTo(tip)];
  }
  const action=combatLedger().events.filter(e=>e.event==='attack').at(-1);
  const row={scenario,clock,frame,t:p.t,dt,i,role:s.type,unit:s.id,seed,order:s.tacticalOrder??'hold',orders,action,root:[s.x,s.z],x,z,
   target:bearing(q?.target),cue:m.strokeCue?.at,stroke:!!m.strokeCue,scan:bearing(m.guardTarget),at:q?.at,age:q?p.t-q.at:null,
   response:!!m.response,start:m.responseStart,swing:m.gesture.swing,phase:p.faceReason,focus:p.faceId,last:p.faceAim,
   base:m.heading,pivot:p.pivoting,join:p.joinScan,yaw:p.yaw,body:yaw(body,8),weapon:yaw(blade,4),hand:hand.toArray(),tip:tip.toArray(),
   neutral,gait:p.gait,guard:p.guard,open:p.bladeOpen,load:p.load,extend:p.extend};
  fs.writeSync(fd,JSON.stringify(row)+'\n');
 };
 for(const role of ['vanguard','lancer'])for(scenario of ['pair','mirror','single','alternate','crowd'])for(const steps of [[50],[25],[9,31,27,13,16,24,33,7],[40]]){
  clock=steps[0];if(film&&(role!=='vanguard'||scenario!=='pair'||clock!==40))continue;
  write=false;boot();enterRole(role);s=unit=liveRole(role);[A,B]=state.enemies;
  state.squads=[s];state.enemies=scenario==='single'?[A]:[A,B];
  const flip=scenario==='mirror'?-1:1;
  Object.assign(A,{x:s.x-.72*flip,z:s.z+.62});
  Object.assign(B,{x:s.x+.76*flip,z:s.z+.62});
  if(scenario==='crowd'){
   Object.assign(B,{x:s.x+.28,z:s.z+.73});action(s.id,{type:'formation',key:'shield'});
  }
  clearNavSpatialGrid();orders=[];miniatureOrder({type:'hold'});
  if(film){reviewVisible=false;refreshReview();Object.assign(cameraRig,{x:s.x-MAP_CENTER.x,z:s.z-(H-1)/2+.1,span:2.28,yaw:0});resize()}
  let next=0;
  for(frame=0;state.time<5.19;frame++){
   if(scenario==='alternate'&&state.time>=next*1.82){
    const e=next++%2?B:A;
    orders.push([state.time,e.id,miniatureOrder({type:'attack',targetId:e.id,...enemyGroundTile(e)})]);
   }
   dt=steps[frame%steps.length]/1000;write=true;tick(dt);write=false;
   if(film)fs.writeSync(fd,view().rgb)
  }
 }
})();
