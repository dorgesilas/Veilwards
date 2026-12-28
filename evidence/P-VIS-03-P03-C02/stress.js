window.stress=mode=>{
 boot();const base=unit;
 state.squads=[];state.enemies=[];
 for(let j=0;j<40;j++){
  const s=structuredClone(base);
  Object.assign(s,{id:j,x:3+1.68*(j%8),z:3+1.85*Math.floor(j/8)});
  if(mode==='crowd'&&j%2)s.x-=.68;
  state.squads.push(s);
  if(mode==='crowd'&&j%8===3)state.enemies.push({x:s.x,z:s.z+1,id:100+j,hp:50,kind:'wisp'});
 }
 Object.assign(cameraRig,{x:0,z:0,span:16.6,yaw:0});
 const cpu=[],frames=[],calls=[],tris=[],heap=[];
 let arrows=0,drawing=0;
 const start=nextFlight;
 for(let i=0;i<195;i++){
  state.time+=.04;
  if(mode==='crowd'&&i%40===20)for(const e of state.enemies)e.x+=i%80===20?3:-3;
  for(const s of state.squads){
   const mobile=mode==='motion'||(mode==='mixed'&&s.id%2);
   if(mobile){s.z+=.027*Math.cos(i*.04);s.route=[{x:s.x,z:s.z+Math.sign(Math.cos(i*.04))}]}
   if((mode==='fire'||mode==='mixed'&&!mobile)&&i%25===0){
    const e={x:s.x+.1,z:s.z+2.3,id:100+s.id,hp:50,kind:'wisp'};
    strike(s,e,'bow',e);
   }
  }
  state.strikes=state.strikes.filter(f=>(f.life-=.04)>0);
  const t=performance.now();tick(0);finishMiniatures();drawFlights(1);
  if(i>=45)cpu.push(performance.now()-t);
  if(i%25===10)heap.push(performance.memory.usedJSHeapSize);
  arrows=Math.max(arrows,bowFlights.length);
  let active=0;
  for(const g of individualVisuals.values())for(const m of g.members.values())if(m.bow.pull>0)active++;
  drawing=Math.max(drawing,active);
  if(i%17===0){
   const a=performance.now();render();
   const gl=renderer.getContext();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
   if(i>=45){frames.push(performance.now()-a);calls.push(renderer.info.render.calls);tris.push(renderer.info.render.triangles)}
  }
 }
 const q=a=>{a.sort((x,y)=>x-y);return [a[Math.floor(a.length*.5)],a[Math.floor(a.length*.95)]]};
 const offsets=Array.from(individualVisuals.values()).flatMap(g=>Array.from(g.members.values(),m=>Math.hypot(m.off.x-m.home.x,m.off.z-m.home.z)));
 return {geometry:renderer.info.memory,stations:offsets.length,cpu:q(cpu),frame:q(frames),calls:q(calls),tris:q(tris),heap,arrows,drawing,shots:nextFlight-start,bodies:miniKits.archer.body.count,wood:bowWood.count,cord:bowCord.count,paths};
}
