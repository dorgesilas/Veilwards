// Long clear local leg isolates the cap from sensing, contacts and separation.
for(const role of Object.keys(lanes)){
 boot();enterRole(role);unit=liveRole(role);tick(0);
 const s=unit,group=individualVisuals.get(s.id),g=group.arrival||group;
 for(const slot of role==='healer'?[0,4]:[0]){
  const m=g.members.get(slot);
  const a={x:s.x,z:s.z+s.range,hp:100,kind:'wisp'};
  g.target=a;m.contact=g.organic?a:null;
  m.off.x=m.goalX=0;m.off.z=-.58;m.goalZ=1.15;m.vx=m.vz=0;
  let peak=0,inner=0,elapsed=0;
  while(m.off.z<1.11&&elapsed<5000){
   const was=m.off.z;
   fluidStep(s,g,m,elapsed/1000,.02,0,0,0,false);
   const speed=(m.off.z-was)/.02;
   peak=Math.max(peak,speed);if(was<=.85)inner=Math.max(inner,speed);
   if(speed<0||m.off.z>1.15)throw Error('overshoot');
   elapsed+=20;
  }
  console.log(JSON.stringify({role,slot,inner,peak,elapsed,end:m.off.z}));
 }
}
