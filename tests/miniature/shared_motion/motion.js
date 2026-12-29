const tag7=process.argv[2],new7=typeof stationSector==='function',film7=!!process.env.FILM;
const raster7=film7?softwareView():null,out7=[],auth7=[],result7=[];
const clocks7=film7?[[40]]:[[40],[20],[9,31,27,13,16,24,33,7]];
function capture7(s,id){
 Object.assign(cameraRig,{x:s.x-MAP_CENTER.x,z:s.z+1-(H-1)/2,span:16.6,yaw:.1});resize();
 fs.writeFileSync('dist/'+tag7+s.type+id+'.rgb',raster7().rgb);
}
for(const role of Object.keys(lanes))for(const clock of clocks7){
 boot();enterRole(role);unit=liveRole(role);const s=unit,heal=role==='healer';
 const a=heal?liveRole('vanguard'):state.enemies[0],d=s.range-.01;
 state.enemies=heal?[]:[a];state.squads=heal?[s,a]:[s];
 Object.assign(s,{x:8,z:5});Object.assign(a,{x:8,z:5+d});
 clearNavSpatialGrid();miniatureOrder({type:'hold'});if(heal)woundRole('vanguard','75');
 tick(0);const g=individualVisuals.get(s.id),v=g.arrival||g,figs=[...v.members.values()];
 let maxAngle=0,expanded=0,maxStep=0,near=Infinity,previous=null,at=0,clip=0;
 let maxReturn=0,late=0,baseline=null,peak=0;
 const frames=[],changes=[[2400,.78],[4200,1.52],[6200,null]];
 for(let i=0,ms=0;ms<17800;i++){
  if(changes.length&&ms>=changes[0][0]){
   const [,angle]=changes.shift();
   a.x=angle===null?15:8+d*Math.sin(angle);a.z=angle===null?12:5+d*Math.cos(angle);
   clearNavSpatialGrid();
   if(heal&&angle!==null)woundRole('vanguard');
  }
  if(ms===7600)miniatureOrder({type:'move',x:8,z:10});
  if(ms===10000)miniatureOrder({type:'hold'});
  if(ms===10400){
   // Reproduce a displaced stationary anchor at a known frame. Exclude
   // the test injection itself from the continuous step metric.
   const m=v.members.get(4);
   m.off.x=1.18;m.off.z=0;
   if(role!=='archer'){m.anchorX=1.18;m.anchorZ=0;m.anchored=m.standing=v.anchored=v.standing=true}
   previous=null;
  }
  const dt=clock[i%clock.length];ms+=dt;tick(dt/1000);drawMiraLines(state.time,1);
  const axis=v.axis||g.target||a,angle=Math.atan2(axis.x-s.x,axis.z-s.z);
  const row=figs.map(m=>{
   const p=miniatureHistory.get(s.id*8+m.slot),x=p.x+MAP_CENTER.x-s.x,z=p.z+(H-1)/2-s.z;
   const combat=g.organic?!!g.target:!!m.post;
   const r=Math.hypot(m.goalX,m.goalZ),degrees=Math.abs(angleDelta(angle,Math.atan2(m.goalX,m.goalZ)))*180/Math.PI;
   if(combat&&r>.85){expanded++;maxAngle=Math.max(maxAngle,degrees)}
   if(ms>14900)maxReturn=Math.max(maxReturn,Math.hypot(x,z));
   if(ms<6200)peak=Math.max(peak,Math.hypot(m.vx||0,m.vz||0));
   return [m.slot,x,z,combat,m.goalX,m.goalZ,r,degrees,m.landing,m.landX,m.landZ,m.vx,m.vz,m.anchored];
  });
  if(ms>=13000&&!baseline)baseline=row;
  for(let j=0;j<row.length;j++){
   const [,x,z]=row[j];
   if(previous){
    const step=Math.hypot(x+s.x-previous[j][0],z+s.z-previous[j][1]);
    if(step>maxStep){maxStep=step;at=ms}
   }
   if(baseline)late=Math.max(late,Math.hypot(x-baseline[j][1],z-baseline[j][2]));
   for(let k=0;k<j;k++)near=Math.min(near,Math.hypot(x-row[k][1],z-row[k][2]));
  }
  previous=row.map(([,x,z])=>[x+s.x,z+s.z]);
  if(i%4===0)frames.push([ms,s.x,s.z,angle,row]);
  auth7.push(JSON.stringify([role,ms,seed,paths,selected,net.slot,state.squads.map(u=>[u.id,u.x,u.z,u.heading,u.moveVelocity,u.tacticalOrder,u.route,u.owner,u.lifecycle,u.hp,u.attack,u.heal]),a.hp,state.combatLedger.nextId,state.strikes,state.effects]));
  if(film7&&i%3===2&&(ms<6200||ms>10400&&ms<=13600))capture7(s,clip++);
 }
 const summary={role,clock:clock[0],expanded,maxAngle,maxStep,at,near,maxReturn,late,peak,clip};
 console.log(JSON.stringify(summary));out7.push({summary,frames});
}
if(!film7){
 fs.writeFileSync('dist/'+tag7+'-motion7.json',JSON.stringify(auth7));
 fs.writeFileSync('evidence/P-VIS-03-P03-C07/'+tag7+'-motion.json',JSON.stringify(out7));
}
