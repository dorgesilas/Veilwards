// C02 grid. No AI or pathfinding. Fire uses real recordCombatHeal/strike
// with test-only renewed wounds. Gait reversals and clocks are scripted.
const c03=typeof miraBand==='function',kind=process.env.KIND||'archer';
const raster=softwareView(),q=a=>{a.sort((x,y)=>x-y);return [.5,.95].map(f=>+a[Math.floor(f*a.length)].toFixed(3))};
for(const mode of ['idle','motion','crowd','fire','mixed']){
 boot();
 const archer=unit;
 if(kind==='healer')enterRole('healer');
 const base=liveRole(kind);state.squads=[];state.enemies=[];
 for(let j=0;j<40;j++){
  const s=structuredClone(mode==='mixed'&&j%2?archer:base);
  Object.assign(s,{id:j,x:3+1.68*(j%8),z:3+1.85*Math.floor(j/8)});
  if(mode==='crowd'&&j%2){s.x-=.68;s.hp-=1}
  state.squads.push(s);
  if(mode==='crowd'&&j%8===3&&kind==='archer')state.enemies.push({x:s.x,z:s.z+1,id:100+j,hp:50,kind:'wisp'});
 }
 Object.assign(cameraRig,{x:0,z:0,span:16.6,yaw:0});replaceViewerSelection([],null);
 const cpu=[],frames=[],calls=[],tris=[],heap=[];
 let arrows=0,up=0,down=0,pending=0,bodies=0,visible=0,simul=0;
 const start=nextFlight;
 global.gc();heap.push(process.memoryUsage().heapUsed);
 for(let i=0;i<195;i++){
  state.time+=.04;
  if(mode==='crowd'&&i%40===20)for(const e of state.enemies)e.x+=i%80===20?3:-3;
  for(const s of state.squads){
   if(mode==='motion'||mode==='mixed'&&s.id%2){
    s.z+=.027*Math.cos(i*.04);s.route=[{x:s.x,z:s.z+Math.sign(Math.cos(i*.04))}];
   }
   if((mode==='fire'||mode==='mixed')&&i%25===0){
    if(s.type==='healer'){
     const target=state.squads[s.id^(mode==='mixed'?2:1)];target.hp=target.maxHp-5;
     const a=beginCombatAction(s,'skill',{source:'healer-basic'});
     const actual=recordCombatHeal(a,target,a.offense.combinedATK);strike(s,target,'heal',target);
     authorizeMira(s,a,target,actual,4);
    }else{
     const e={x:s.x+.1,z:s.z+2.3,id:100+s.id,hp:50,kind:'wisp'};
     strike(s,e,'bow',e);
    }
   }
  }
  state.strikes=state.strikes.filter(f=>(f.life-=.04)>0);
  ink.length=0;
  const t=performance.now();tick(0);finishMiniatures();drawFlights(1);if(c03)drawMiraLines(state.time,1);
  if(i>=45)cpu.push(performance.now()-t);
  if(i%25===10)heap.push(process.memoryUsage().heapUsed);
  arrows=Math.max(arrows,bowFlights.length);
  if(c03){
   let rise=0,fall=0,p=0;
   for(const f of activeLines)if(f.falling)fall++;else if(state.time-f.at<riseTime)rise++;
   for(const s of state.squads)for(const q of miraCasts.get(s)||[])if(q.count)p+=3-q.queue[q.first].sent;
   pending=Math.max(pending,p);up=Math.max(up,rise);down=Math.max(down,fall);simul=Math.max(simul,rise+fall);
  }
  if(i%17===0){
   const a=performance.now(),r=raster();
   if(i>=45){frames.push(performance.now()-a);calls.push(r.calls);tris.push(r.tris)}
   bodies=visible=0;
   for(const batch of [miniKits.archer.body,...(c03?[acolytes,miraBody]:[])]){
    bodies+=batch.count;
    for(let j=0;j<batch.count;j++){
     const v=new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(batch.instanceMatrix.array,j*16)).project(camera);
     if(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<=1)visible++;
    }
   }
   if(bodies!==200||visible!==200)throw Error('visible '+visible+' submitted '+bodies);
  }
 }
 global.gc();heap.push(process.memoryUsage().heapUsed);
 console.log(JSON.stringify({tag:process.argv[2],kind,mode,bodies,visible,captains:c03?miraBody.count:0,followers:c03?acolytes.count:0,
  cpu:q(cpu),frame:q(frames),calls:q(calls),tris:q(tris),heap,arrows,shots:nextFlight-start,up,down,simul,pending,paths,
  stats:c03?miraStats:null}));
}
