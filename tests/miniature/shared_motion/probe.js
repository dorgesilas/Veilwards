for(const role of Object.keys(lanes)){
 boot();enterRole(role);unit=liveRole(role);state.enemies=[];tick(0);
 const s=unit,g=individualVisuals.get(s.id),v=g.arrival||g;
 marchTo(9);
 for(let j=0;j<55;j++)tick(.04);
 miniatureOrder({type:'hold'});tick(.04);
 const m=v.members.get(4);
 m.off.x=1.18;m.off.z=0;m.anchorX=1.18;m.anchorZ=0;m.anchored=true;v.anchored=true;v.standing=true;m.standing=true;
 for(let j=0;j<155;j++)tick(.04);
 const p=miniatureHistory.get(s.id*8+4);
 console.log(role,'displayed',Math.hypot(p.x+MAP_CENTER.x-s.x,p.z+(H-1)/2-s.z),'off',Math.hypot(m.off.x,m.off.z),m.anchored);
}
boot();enterRole('healer');unit=liveRole('healer');tick(0);
const group7=individualVisuals.get(unit.id).arrival;
for(let i=0;i<150;i++){
 const left=i%30<15;
 for(const [k,role] of ['vanguard','lancer'].entries()){
  const u=liveRole(role);u.x=unit.x+(k?1:-1)*(left===!!k?1.2:2.5);u.attackPulse=left===!!k?.4:0;
 }
 state.time+=.04;tick(0);
 if(i%15===10)console.log(i,[...group7.members.values()].map(m=>m.watch?.id));
}
