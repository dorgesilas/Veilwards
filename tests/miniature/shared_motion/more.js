// Matched free and temporarily blocked radial returns, renewed engagement,
// zero-time redraw and an explicit stance change in the shared viewer.
for(const role of Object.keys(lanes)){
 boot();enterRole(role);unit=liveRole(role);state.enemies=[];
 const s=unit;tick(0);const g=individualVisuals.get(s.id),v=g.arrival||g;
 const m=v.members.get(4),open=occupationGroundOpen;
 function displace(distance){
  m.off.x=distance;m.off.z=0;
  if(m.anchored){m.anchorX=distance;m.anchorZ=0}
 }
 const x=()=>miniatureHistory.get(s.id*8+4).x+MAP_CENTER.x-s.x;
 let speeds=[];
 for(const r of [.89,1.25]){
  displace(r);tick(0);const first=x();tick(0);
  if(first!==x())throw Error('zero dt');
  let peak=0;
  for(let j=0;j<115;j++){const prev=x();tick(.04);peak=Math.max(peak,Math.abs(x()-prev)/.04)}
  speeds.push(peak);
  if(Math.hypot(m.off.x,m.off.z)>.85)throw Error('landing');
 }
 if(speeds[0]>=speeds[1])throw Error('speed');
 displace(1.15);occupationGroundOpen=(u,X,Z,ox,oz)=>u===s&&ox>1&&X<ox?false:open(u,X,Z,ox,oz);
 for(let j=0;j<20;j++)tick(.04);
 const blockedX=x();occupationGroundOpen=open;
 for(let j=0;j<100;j++)tick(.04);
 if(Math.abs(blockedX-1.15)>.001||x()>.85)throw Error('blocked recovery');
 console.log(role,speeds,'wall',blockedX,'free',x());
}
for(const role of Object.keys(lanes)){
 boot();enterRole(role);unit=liveRole(role);
 const s=unit,a=role==='healer'?liveRole('vanguard'):state.enemies[0];
 tick(0);const g=individualVisuals.get(s.id),v=g.arrival||g,m=v.members.get(4);
 m.off.x=0;m.off.z=1.19;tick(.04);
 const start=m.off.z;
 a.x=s.x;a.z=s.z+s.range-.01;clearNavSpatialGrid();
 if(role==='healer')woundRole('vanguard');
 let active=false,low=start;
 for(let j=0;j<10;j++){
  tick(.04);low=Math.min(low,m.off.z);
  if(g.target||m.engagement)active=true;
 }
 console.log('combat during recovery',role,start,low,active,m.off.z,m.landing);
 if(!active||m.landing)throw Error('priority');
}
